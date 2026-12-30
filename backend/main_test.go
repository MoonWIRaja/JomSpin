package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestJomSpinFullLifecycle(t *testing.T) {
	tmpDir := t.TempDir()
	srv, err := NewServer(tmpDir)
	if err != nil {
		t.Fatalf("NewServer failed: %v", err)
	}
	defer srv.Close()

	handler := srv.Routes()

	// 1. Initial state should be empty with default title "JomSpin"
	req := httptest.NewRequest(http.MethodGet, "/api/state", nil)
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var st AppState
	if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil {
		t.Fatalf("unmarshal state: %v", err)
	}
	if st.Settings.EventTitle != "JomSpin" || st.TotalCount != 0 {
		t.Fatalf("unexpected initial state: %+v", st)
	}

	// 2. Add 4 names
	body, _ := json.Marshal(map[string]any{
		"names": []string{"Aisyah Sofia", "Danial Hakim", "Mei Ling", "Rajan Kumar"},
	})
	req = httptest.NewRequest(http.MethodPost, "/api/names", bytes.NewReader(body))
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d: %s", rec.Code, rec.Body.String())
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &st)
	if st.TotalCount != 4 || st.RemainingCount != 4 || st.DrawnCount != 0 {
		t.Fatalf("expected 4 total/remaining, got %+v", st)
	}

	// 3. Spin 4 times — every spin must pick a unique winner
	seenWinners := map[int64]bool{}
	for round := 1; round <= 4; round++ {
		req = httptest.NewRequest(http.MethodPost, "/api/spin", nil)
		rec = httptest.NewRecorder()
		handler.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("round %d expected 200, got %d: %s", round, rec.Code, rec.Body.String())
		}
		var sp SpinResponse
		if err := json.Unmarshal(rec.Body.Bytes(), &sp); err != nil {
			t.Fatalf("unmarshal spin: %v", err)
		}
		if sp.Round != round {
			t.Fatalf("expected round %d, got %d", round, sp.Round)
		}
		if seenWinners[sp.Winner.ID] {
			t.Fatalf("winner %s (id=%d) was drawn twice!", sp.Winner.Name, sp.Winner.ID)
		}
		seenWinners[sp.Winner.ID] = true
		// The last item is only the name peeking out below the winner
		if len(sp.ReelNames) != 49 || sp.ReelNames[47] != sp.Winner.Name {
			t.Fatalf("expected 49 reel items with the winner at index 47, got %v", sp.ReelNames)
		}
		if sp.State.RemainingCount != 4-round || sp.State.DrawnCount != round {
			t.Fatalf("unexpected counts after round %d: %+v", round, sp.State)
		}
	}

	// 4. 5th spin must return 409 Conflict (empty pool)
	req = httptest.NewRequest(http.MethodPost, "/api/spin", nil)
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusConflict {
		t.Fatalf("expected 409 Conflict on empty pool, got %d", rec.Code)
	}

	// 5. Reset restores all 4 names back into the active pool
	req = httptest.NewRequest(http.MethodPost, "/api/reset", nil)
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on reset, got %d", rec.Code)
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &st)
	if st.TotalCount != 4 || st.RemainingCount != 4 || st.DrawnCount != 0 || len(st.Winners) != 0 {
		t.Fatalf("reset did not restore pool: %+v", st)
	}

	// 6. Update settings (title + wallpaper URL)
	setBody, _ := json.Marshal(Settings{
		EventTitle:   "Annual Grand Dinner 2026",
		EventSubtext: "GRAND LUCKY DRAW",
		WallpaperURL: "https://example.com/bg.png",
		SoundEnabled: false,
	})
	req = httptest.NewRequest(http.MethodPut, "/api/settings", bytes.NewReader(setBody))
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("settings update failed: %d", rec.Code)
	}
	_ = json.Unmarshal(rec.Body.Bytes(), &st)
	if st.Settings.EventTitle != "Annual Grand Dinner 2026" || st.Settings.SoundEnabled != false {
		t.Fatalf("settings did not persist: %+v", st.Settings)
	}
}

