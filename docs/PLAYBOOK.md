# Project Playbook: JomSpin Desktop Application

## 1. The Goal
Build **JomSpin**, an open-source, cross-platform desktop lucky-draw application (Windows, macOS, Linux) with a **Go + SQLite** backend (`crypto/rand` cryptographic winner selection) and a **Next.js + React + TypeScript** frontend styled in **Neo-Brutalist + Soft Morphism** (Off-White Mint `#F3FAF5`, Matcha `#74C69D` / `#2D6A4F`, Vibrant Pink `#FF5D8F`, Hard Ink `#16231B`).

### Core Requirements & Scope
1. **Desktop App & Cross-Platform Installers**:
   - Single-binary / packaged desktop application embedding the Next.js static export (`frontend/out`) inside the Go backend (`embed.FS`), launched inside a native OS desktop window / frameless app window (`--app` mode / native desktop launcher) with desktop shortcuts & uninstaller.
   - Generate actual **Windows Installer (`JomSpin-Setup-Windows-x64.exe` + `.zip`)**, **macOS App Bundle & Installer (`JomSpin-macOS-universal.dmg.zip` / `.pkg` script)**, and **Linux Installer (`JomSpin-Linux-x64.deb` / `.tar.gz` + `install.sh`)** in `dist/`.
   - **Stop before installing**: Do NOT run the installer automatically—hand off the built installer paths to the user so they can install it themselves and report back.
2. **Custom Brand Logo (`toolbox/logo.svg`, `toolbox/logo.png`, `.ico`)**:
   - Designed in Neo-Brutalist Matcha & Pink style and used in the app header, loading screen, window favicon, and desktop installer icon.
3. **Pre-Render Loading Screen**:
   - Smooth, animated Neo-Brutalist + Soft Morphism splash/loading screen on initial app open that waits until backend state (`/api/state`), fonts, custom wallpaper, and participant pool are 100% loaded and hydrated before revealing the main interface.
4. **Spin Page (Main Screen)**:
   - Editable Event Title (default `JomSpin`) and optional custom background wallpaper (file upload or URL, persisted in SQLite).
   - Three live Neo-Brutalist + Soft Morphic stat counters: **TOTAL POOL**, **REMAINING**, and **DRAWN**.
   - High-fps vertical **Slot-Machine Roller** with physics deceleration, blur effect during high speed, and deterministic stop on the server's `crypto/rand` selected winner.
   - Winner celebration banner, custom multi-color Matcha/Pink confetti cannon, sound effects (Web Audio API synthesizer toggleable on/off—zero external audio dependency!), and **Winners History by Round** drawer/panel.
   - **Reset Button** with a **Confirmation Popup Modal** to restore all drawn names back into the active pool and clear rounds.
5. **Names Management Page / View**:
   - Accessible via the **Add / Manage Names** button.
   - Single & Bulk Name entry (add one name or paste a multi-line list / CSV of participants), search/filter participants, status badge (`In Pool` vs `Drawn #Round`), delete individual name, or load sample demo names.

## 2. The Steps in Order
1. **Create Brand Assets (`toolbox/`)**: Generate `toolbox/logo.svg`, `toolbox/logo.png`, and `toolbox/logo.ico` using Go `image/png` + vector rendering and copy to `frontend/public/`.
2. **Build Go + SQLite Backend (`backend/`)**:
   - Initialize `jomspin/backend` with pure-Go SQLite (`modernc.org/sqlite`) or transactional JSON+SQLite hybrid store in user's AppData (`os.UserConfigDir()/JomSpin`), plus `crypto/rand` selection.
   - Endpoints: `GET /api/state`, `POST /api/names` (supports single or bulk names), `DELETE /api/names/{id}`, `POST /api/spin`, `POST /api/reset`, `PUT /api/settings`, `POST /api/wallpaper`, `DELETE /api/wallpaper`.
   - Write unit tests (`backend/main_test.go`) verifying cryptographic draw uniqueness, 409 on empty pool, reset restoration, and settings persistence.
3. **Build Next.js + React + TypeScript Frontend (`frontend/`)**:
   - Configure static export (`output: 'export'`) so Go can embed the entire compiled UI into a single executable.
   - Implement the **Pre-Render Loading Screen** (waits for `/api/state` + image/font readiness + smooth exit transition).
   - Implement **Spin View** (3 counters, Slot-Machine vertical reel with Framer-like spring physics, Confetti canvas, WebAudio arcade ticks & win fanfare, Winners by Round list, Reset confirmation modal, Settings modal for Event Title & Wallpaper).
   - Implement **Names View** (Single & Bulk add, search filter, status filter, individual delete, quick demo seed).
4. **Desktop App Launcher & Cross-Platform Installers (`dist/`)**:
   - Embed `frontend/out` into the Go binary and add native desktop window launcher (launches native chromeless app window on Windows/macOS/Linux with system tray / auto-shutdown when window closes, or standalone browser fallback).
   - Build cross-platform binaries (`windows/amd64`, `darwin/amd64`, `darwin/arm64`, `linux/amd64`) and package native installers in `dist/`:
     - `dist/JomSpin-Setup-Windows-x64.exe` (Self-extracting GUI installer with Desktop & Start Menu shortcuts + Uninstaller).
     - `dist/JomSpin-macOS-AppBundle.zip` (`JomSpin.app` macOS bundle + `install-macos.command`).
     - `dist/JomSpin-Linux-x64.deb` & `dist/JomSpin-Linux-x64.tar.gz` (with `.desktop` entry & installer).
5. **Verify & Hand Off**:
   - Run `go test ./...`, Next.js build, and verify all installer packages exist in `dist/`.
   - Notify user that installers are ready for manual installation.

## 3. The Rules
- **Design Read (`design-taste-frontend` + `ui-ux-pro-max` + `design-motion-principles`)**:
  - *Reading this as: Interactive Desktop Event & Lucky Draw Application for live stage projection and desktop operators, with a Neo-Brutalist + Soft Morphism aesthetic in Off-White Mint (`#F3FAF5`), Matcha Green (`#74C69D` / `#2D6A4F`), and Vibrant Pink (`#FF5D8F`), using Plus Jakarta Sans / Space Grotesk + JetBrains Mono.*
  - `DESIGN_VARIANCE: 8`, `MOTION_INTENSITY: 7`, `VISUAL_DENSITY: 4`.
  - Respect `prefers-reduced-motion`. All buttons and inputs meet WCAG AA contrast with 2.5px ink borders (`#16231B`), hard offset shadows (`4px 4px 0px #16231B`), and soft inner morphic highlights (`inset 0 2px 4px rgba(255,255,255,0.75)`).
- **Ponytail & RTK**: Zero bloat, stdlib `net/http` + `crypto/rand`, embedded static assets, clean tests.
- **Toolbox Binding**: `toolbox/logo.svg`, `toolbox/logo.png`, `toolbox/logo.ico`, and `toolbox/generate_assets.go` are bound here as the canonical brand assets.
- **RecordTurn**: Call `RecordTurn` on completion.

## 4. What Done Looks Like
- `go test -v ./...` in `backend/` passes 100%.
- `npm run build` in `frontend/` compiles cleanly with zero TypeScript or lint errors.
- `toolbox/logo.png`, `toolbox/logo.svg`, and `toolbox/logo.ico` exist and are rendered in the UI and Windows executable.
- `dist/` contains ready-to-install packages for Windows (`.exe`), macOS (`.app.zip`), and Linux (`.deb` / `.tar.gz`), and execution pauses for the user to install and test.
