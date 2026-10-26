package main

import (
	"crypto/rand"
	"database/sql"
	"embed"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"io/fs"
	"log"
	"math/big"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	_ "modernc.org/sqlite"
)

//go:embed all:ui
var embeddedUI embed.FS

type Participant struct {
	ID         int64   `json:"id"`
	Name       string  `json:"name"`
	DrawnRound *int    `json:"drawn_round"`
	DrawnAt    *string `json:"drawn_at"`
	CreatedAt  string  `json:"created_at"`
}

type Settings struct {
	EventTitle   string `json:"event_title"`
	EventSubtext string `json:"event_subtext"`
	WallpaperURL string `json:"wallpaper_url"`
	SoundEnabled bool   `json:"sound_enabled"`
}

type AppState struct {
	Settings       Settings      `json:"settings"`
	TotalCount     int           `json:"total_count"`
	RemainingCount int           `json:"remaining_count"`
	DrawnCount     int           `json:"drawn_count"`
	CurrentRound   int           `json:"current_round"`
	Names          []Participant `json:"names"`
	Winners        []Participant `json:"winners"`
}

type SpinResponse struct {
	Winner       Participant `json:"winner"`
	Round        int         `json:"round"`
	ReelNames    []string    `json:"reel_names"`
	State        AppState    `json:"state"`
}

type Server struct {
	db      *sql.DB
	dataDir string
	mu      sync.Mutex
}

func NewServer(dataDir string) (*Server, error) {
	if err := os.MkdirAll(filepath.Join(dataDir, "wallpapers"), 0755); err != nil {
		return nil, err
	}
	dbPath := filepath.Join(dataDir, "jomspin.db")
	db, err := sql.Open("sqlite", dbPath)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)

	s := &Server{
		db:      db,
		dataDir: dataDir,
	}
	if err := s.initSchema(); err != nil {
		db.Close()
		return nil, err
	}
	return s, nil
}

func (s *Server) Close() error {
	return s.db.Close()
}

func (s *Server) initSchema() error {
	queries := []string{
		`CREATE TABLE IF NOT EXISTS names (
			id INTEGER PRIMARY KEY AUTOINCREMENT,
			name TEXT NOT NULL,
			drawn_round INTEGER NULL,
			drawn_at TEXT NULL,
			created_at TEXT NOT NULL
		);`,
		`CREATE TABLE IF NOT EXISTS settings (
			key TEXT PRIMARY KEY,
			value TEXT NOT NULL
		);`,
	}
	for _, q := range queries {
		if _, err := s.db.Exec(q); err != nil {
			return err
		}
	}

	defaults := map[string]string{
		"event_title":   "JomSpin",
		"event_subtext": "LUCKY DRAW SYSTEM",
		"wallpaper_url": "",
		"sound_enabled": "true",
	}
	for k, v := range defaults {
		_, err := s.db.Exec(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`, k, v)
		if err != nil {
			return err
		}
	}
	return nil
}

func (s *Server) getStateLocked() (AppState, error) {
	st := AppState{
		Settings: Settings{
			EventTitle:   "JomSpin",
			EventSubtext: "LUCKY DRAW SYSTEM",
			SoundEnabled: true,
		},
		Names:   []Participant{},
		Winners: []Participant{},
	}

	rows, err := s.db.Query(`SELECT key, value FROM settings`)
	if err != nil {
		return st, err
	}
	defer rows.Close()
	for rows.Next() {
		var k, v string
		if err := rows.Scan(&k, &v); err != nil {
			return st, err
		}
		switch k {
		case "event_title":
			if strings.TrimSpace(v) != "" {
				st.Settings.EventTitle = v
			}
		case "event_subtext":
			st.Settings.EventSubtext = v
		case "wallpaper_url":
			st.Settings.WallpaperURL = v
		case "sound_enabled":
			st.Settings.SoundEnabled = (v == "true")
		}
	}

	pRows, err := s.db.Query(`SELECT id, name, drawn_round, drawn_at, created_at FROM names ORDER BY id ASC`)
	if err != nil {
		return st, err
	}
	defer pRows.Close()

	maxRound := 0
	for pRows.Next() {
		var p Participant
		var dr sql.NullInt64
		var da sql.NullString
		if err := pRows.Scan(&p.ID, &p.Name, &dr, &da, &p.CreatedAt); err != nil {
			return st, err
		}
		if dr.Valid {
			r := int(dr.Int64)
			p.DrawnRound = &r
			if r > maxRound {
				maxRound = r
			}
		}
		if da.Valid {
			str := da.String
			p.DrawnAt = &str
		}
		st.Names = append(st.Names, p)
		if p.DrawnRound == nil {
			st.RemainingCount++
		} else {
			st.DrawnCount++
		}
	}

	st.TotalCount = len(st.Names)
	st.CurrentRound = maxRound

	// Winners ordered from latest round down to round 1
	wRows, err := s.db.Query(`SELECT id, name, drawn_round, drawn_at, created_at FROM names WHERE drawn_round IS NOT NULL ORDER BY drawn_round DESC`)
	if err != nil {
		return st, err
	}
	defer wRows.Close()
	for wRows.Next() {
		var p Participant
		var dr sql.NullInt64
		var da sql.NullString
		if err := wRows.Scan(&p.ID, &p.Name, &dr, &da, &p.CreatedAt); err != nil {
			return st, err
		}
		if dr.Valid {
			r := int(dr.Int64)
			p.DrawnRound = &r
		}
		if da.Valid {
			str := da.String
			p.DrawnAt = &str
		}
		st.Winners = append(st.Winners, p)
	}

	return st, nil
}

func writeJSON(w http.ResponseWriter, code int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeErr(w http.ResponseWriter, code int, msg string) {
	writeJSON(w, code, map[string]string{"error": msg})
}

func (s *Server) withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("/api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "app": "JomSpin", "version": "1.5.1"})
	})

	mux.HandleFunc("/api/shutdown", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "shutting_down"})
		go func() {
			time.Sleep(150 * time.Millisecond)
			_ = s.Close()
			os.Exit(0)
		}()
	})

	mux.HandleFunc("/api/state", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}
		s.mu.Lock()
		defer s.mu.Unlock()
		st, err := s.getStateLocked()
		if err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, st)
	})

	mux.HandleFunc("/api/names", func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		defer s.mu.Unlock()

		switch r.Method {
		case http.MethodGet:
			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, st)

		case http.MethodPost:
			var req struct {
				Name  string   `json:"name"`
				Names []string `json:"names"`
			}
			if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
				writeErr(w, http.StatusBadRequest, "invalid JSON payload")
				return
			}

			var candidates []string
			if strings.TrimSpace(req.Name) != "" {
				for _, line := range strings.Split(req.Name, "\n") {
					candidates = append(candidates, line)
				}
			}
			candidates = append(candidates, req.Names...)

			var cleaned []string
			for _, raw := range candidates {
				c := strings.TrimSpace(raw)
				if c == "" {
					continue
				}
				if len([]rune(c)) > 120 {
					c = string([]rune(c)[:120])
				}
				cleaned = append(cleaned, c)
			}

			if len(cleaned) == 0 {
				writeErr(w, http.StatusBadRequest, "Please enter at least one non-empty name.")
				return
			}

			now := time.Now().UTC().Format(time.RFC3339)
			tx, err := s.db.Begin()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			stmt, err := tx.Prepare(`INSERT INTO names (name, created_at) VALUES (?, ?)`)
			if err != nil {
				_ = tx.Rollback()
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			defer stmt.Close()

			for _, n := range cleaned {
				if _, err := stmt.Exec(n, now); err != nil {
					_ = tx.Rollback()
					writeErr(w, http.StatusInternalServerError, err.Error())
					return
				}
			}
			if err := tx.Commit(); err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}

			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusCreated, st)

		case http.MethodDelete:
			// Clear ALL names when DELETE /api/names?all=true
			if r.URL.Query().Get("all") != "true" {
				writeErr(w, http.StatusBadRequest, "use DELETE /api/names/{id} or ?all=true")
				return
			}
			if _, err := s.db.Exec(`DELETE FROM names`); err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, st)

		default:
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
		}
	})

	mux.HandleFunc("/api/names/", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodDelete {
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}
		idStr := strings.TrimPrefix(r.URL.Path, "/api/names/")
		id, err := strconv.ParseInt(idStr, 10, 64)
		if err != nil || id <= 0 {
			writeErr(w, http.StatusBadRequest, "invalid participant ID")
			return
		}
		s.mu.Lock()
		defer s.mu.Unlock()

		res, err := s.db.Exec(`DELETE FROM names WHERE id = ?`, id)
		if err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
		aff, _ := res.RowsAffected()
		if aff == 0 {
			writeErr(w, http.StatusNotFound, "participant not found")
			return
		}
		st, err := s.getStateLocked()
		if err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, st)
	})

	mux.HandleFunc("/api/spin", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}
		s.mu.Lock()
		defer s.mu.Unlock()

		stBefore, err := s.getStateLocked()
		if err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}

		var available []Participant
		for _, p := range stBefore.Names {
			if p.DrawnRound == nil {
				available = append(available, p)
			}
		}

		if len(available) == 0 {
			writeErr(w, http.StatusConflict, "No remaining names in the pool! Reset or add new names to spin.")
			return
		}

		idxBig, err := rand.Int(rand.Reader, big.NewInt(int64(len(available))))
		if err != nil {
			writeErr(w, http.StatusInternalServerError, "crypto/rand failed")
			return
		}
		chosen := available[idxBig.Int64()]
		nextRound := stBefore.CurrentRound + 1
		now := time.Now().UTC().Format(time.RFC3339)

		if _, err := s.db.Exec(`UPDATE names SET drawn_round = ?, drawn_at = ? WHERE id = ?`, nextRound, now, chosen.ID); err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}

		chosen.DrawnRound = &nextRound
		chosen.DrawnAt = &now

		// Build a 49-item visual slot reel where the winner is at index 47 (the active stop)
		// and index 48 provides the bottom ghost row after the wheel stops.
		// Ensure adjacent items differ when possible so every step visually rolls.
		reel := make([]string, 0, 49)
		for i := 0; i < 47; i++ {
			rBig, _ := rand.Int(rand.Reader, big.NewInt(int64(len(available))))
			candidate := available[rBig.Int64()].Name
			if len(available) > 1 && len(reel) > 0 && candidate == reel[len(reel)-1] {
				candidate = available[(rBig.Int64()+1)%int64(len(available))].Name
			}
			// Also ensure item 46 (the top ghost row right before the winner) differs from chosen.Name
			if i == 46 && len(available) > 1 && candidate == chosen.Name {
				for _, p := range available {
					if p.Name != chosen.Name {
						candidate = p.Name
						break
					}
				}
			}
			reel = append(reel, candidate)
		}
		reel = append(reel, chosen.Name)

		// Add 1 trailing ghost item at index 48 so the bottom ghost row is always populated when stopped
		bottomGhost := chosen.Name
		if len(available) > 1 {
			rBig, _ := rand.Int(rand.Reader, big.NewInt(int64(len(available))))
			candidate := available[rBig.Int64()].Name
			if candidate == chosen.Name {
				candidate = available[(rBig.Int64()+1)%int64(len(available))].Name
			}
			bottomGhost = candidate
		} else if len(stBefore.Names) > 1 {
			for _, p := range stBefore.Names {
				if p.Name != chosen.Name {
					bottomGhost = p.Name
					break
				}
			}
		}
		reel = append(reel, bottomGhost)

		stAfter, err := s.getStateLocked()
		if err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}

		writeJSON(w, http.StatusOK, SpinResponse{
			Winner:    chosen,
			Round:     nextRound,
			ReelNames: reel,
			State:     stAfter,
		})
	})

	mux.HandleFunc("/api/reset", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
			return
		}
		s.mu.Lock()
		defer s.mu.Unlock()

		if _, err := s.db.Exec(`UPDATE names SET drawn_round = NULL, drawn_at = NULL`); err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
		st, err := s.getStateLocked()
		if err != nil {
			writeErr(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, st)
	})

	mux.HandleFunc("/api/settings", func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		defer s.mu.Unlock()

		switch r.Method {
		case http.MethodGet:
			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, st.Settings)

		case http.MethodPut, http.MethodPost:
			var req Settings
			if err := json.NewDecoder(io.LimitReader(r.Body, 1<<20)).Decode(&req); err != nil {
				writeErr(w, http.StatusBadRequest, "invalid settings JSON")
				return
			}
			title := strings.TrimSpace(req.EventTitle)
			if title == "" {
				title = "JomSpin"
			}
			if len([]rune(title)) > 80 {
				title = string([]rune(title)[:80])
			}
			sub := strings.TrimSpace(req.EventSubtext)
			if len([]rune(sub)) > 100 {
				sub = string([]rune(sub)[:100])
			}
			soundStr := "false"
			if req.SoundEnabled {
				soundStr = "true"
			}

			updates := map[string]string{
				"event_title":   title,
				"event_subtext": sub,
				"wallpaper_url": strings.TrimSpace(req.WallpaperURL),
				"sound_enabled": soundStr,
			}
			for k, v := range updates {
				if _, err := s.db.Exec(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, k, v); err != nil {
					writeErr(w, http.StatusInternalServerError, err.Error())
					return
				}
			}
			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, st)

		default:
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
		}
	})

	mux.HandleFunc("/api/wallpaper", func(w http.ResponseWriter, r *http.Request) {
		s.mu.Lock()
		defer s.mu.Unlock()

		switch r.Method {
		case http.MethodPost:
			// Max 10 MB image upload
			r.Body = http.MaxBytesReader(w, r.Body, 10<<20)
			if err := r.ParseMultipartForm(10 << 20); err != nil {
				writeErr(w, http.StatusBadRequest, "File too large (max 10 MB) or invalid multipart form.")
				return
			}
			file, header, err := r.FormFile("file")
			if err != nil {
				writeErr(w, http.StatusBadRequest, "missing 'file' field")
				return
			}
			defer file.Close()

			buf, err := io.ReadAll(file)
			if err != nil || len(buf) == 0 {
				writeErr(w, http.StatusBadRequest, "failed to read image file")
				return
			}
			mime := http.DetectContentType(buf)
			ext := ""
			switch mime {
			case "image/png":
				ext = ".png"
			case "image/jpeg":
				ext = ".jpg"
			case "image/webp":
				ext = ".webp"
			case "image/gif":
				ext = ".gif"
			default:
				lowName := strings.ToLower(header.Filename)
				if strings.HasSuffix(lowName, ".svg") {
					ext = ".svg"
				} else {
					writeErr(w, http.StatusBadRequest, "Unsupported file type. Upload PNG, JPG, WEBP, GIF, or SVG.")
					return
				}
			}

			filename := fmt.Sprintf("wallpaper_%d%s", time.Now().UnixNano(), ext)
			dest := filepath.Join(s.dataDir, "wallpapers", filename)
			if err := os.WriteFile(dest, buf, 0644); err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}

			urlPath := "/wallpapers/" + filename
			if _, err := s.db.Exec(`INSERT INTO settings (key, value) VALUES ('wallpaper_url', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, urlPath); err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}

			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, st)

		case http.MethodDelete:
			if _, err := s.db.Exec(`UPDATE settings SET value = '' WHERE key = 'wallpaper_url'`); err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			st, err := s.getStateLocked()
			if err != nil {
				writeErr(w, http.StatusInternalServerError, err.Error())
				return
			}
			writeJSON(w, http.StatusOK, st)

		default:
			writeErr(w, http.StatusMethodNotAllowed, "method not allowed")
		}
	})

	// Serve uploaded wallpapers
	wallFS := http.FileServer(http.Dir(filepath.Join(s.dataDir, "wallpapers")))
	mux.Handle("/wallpapers/", http.StripPrefix("/wallpapers/", wallFS))

	// Serve embedded Next.js UI fallback
	uiSub, err := fs.Sub(embeddedUI, "ui")
	if err == nil {
		fileServer := http.FileServer(http.FS(uiSub))
		mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
			path := strings.TrimPrefix(r.URL.Path, "/")
			if path == "" {
				path = "index.html"
			}
			if _, statErr := fs.Stat(uiSub, path); statErr == nil {
				fileServer.ServeHTTP(w, r)
				return
			}
			// SPA fallback to index.html
			r.URL.Path = "/"
			fileServer.ServeHTTP(w, r)
		})
	}

	return s.withCORS(mux)
}

func defaultDataDir() string {
	if env := os.Getenv("JOMSPIN_DATA_DIR"); env != "" {
		return env
	}
	cfg, err := os.UserConfigDir()
	if err != nil {
		return "./data"
	}
	return filepath.Join(cfg, "JomSpin")
}

// launchBrowserAppFallback opens JomSpin in an app window if native WebView2 is unavailable
func launchBrowserAppFallback(url string) *exec.Cmd {
	switch runtime.GOOS {
	case "windows":
		candidates := []string{
			filepath.Join(os.Getenv("ProgramFiles(x86)"), "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(os.Getenv("ProgramFiles"), "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(os.Getenv("ProgramFiles"), "Google", "Chrome", "Application", "chrome.exe"),
			filepath.Join(os.Getenv("LocalAppData"), "Google", "Chrome", "Application", "chrome.exe"),
		}
		for _, bin := range candidates {
			if _, err := os.Stat(bin); err == nil {
				profileDir := filepath.Join(defaultDataDir(), "webview-profile")
				_ = os.MkdirAll(profileDir, 0755)
				cmd := exec.Command(bin,
					"--app="+url,
					"--user-data-dir="+profileDir,
					"--no-first-run",
					"--no-default-browser-check",
					"--start-maximized",
					"--window-size=1440,920",
					"--disable-extensions",
				)
				if err := cmd.Start(); err == nil {
					go func() {
						_ = cmd.Wait()
						os.Exit(0)
					}()
					return cmd
				}
			}
		}
		cmd := exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
		_ = cmd.Start()
		return nil

	case "darwin":
		chromeApp := "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
		if _, err := os.Stat(chromeApp); err == nil {
			cmd := exec.Command(chromeApp, "--app="+url, "--window-size=1280,820")
			if err := cmd.Start(); err == nil {
				return cmd
			}
		}
		_ = exec.Command("open", url).Start()
		return nil

	default:
		for _, bin := range []string{"google-chrome", "chromium", "chromium-browser", "microsoft-edge"} {
			if path, err := exec.LookPath(bin); err == nil {
				cmd := exec.Command(path, "--app="+url, "--window-size=1280,820")
				if err := cmd.Start(); err == nil {
					return cmd
				}
			}
		}
		_ = exec.Command("xdg-open", url).Start()
		return nil
	}
}

func main() {
	portFlag := flag.Int("port", 0, "HTTP port (0 = auto-pick free port for desktop mode, 8080 for server mode)")
	headless := flag.Bool("server", false, "Run as headless HTTP server without launching desktop window")
	dataDirFlag := flag.String("data", defaultDataDir(), "Directory for SQLite database and uploaded wallpapers")
	flag.Parse()

	srv, err := NewServer(*dataDirFlag)
	if err != nil {
		log.Fatalf("failed to start JomSpin store: %v", err)
	}
	defer srv.Close()

	listenAddr := "127.0.0.1:0"
	if *portFlag > 0 {
		listenAddr = fmt.Sprintf("127.0.0.1:%d", *portFlag)
	} else if *headless {
		listenAddr = "127.0.0.1:8080"
	}

	ln, err := net.Listen("tcp", listenAddr)
	if err != nil {
		// Fallback to any ephemeral port if 8080 is busy
		ln, err = net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			log.Fatalf("failed to bind TCP listener: %v", err)
		}
	}

	actualPort := ln.Addr().(*net.TCPAddr).Port
	url := fmt.Sprintf("http://127.0.0.1:%d", actualPort)
	log.Printf("JomSpin running at %s (data: %s)", url, *dataDirFlag)

	httpServer := &http.Server{
		Handler:           srv.Routes(),
		ReadHeaderTimeout: 10 * time.Second,
	}

	if *headless {
		if err := httpServer.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
		return
	}

	go func() {
		if err := httpServer.Serve(ln); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server error: %v", err)
		}
	}()

	runDesktopApp(url)
	_ = httpServer.Close()
}

