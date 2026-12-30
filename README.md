<div align="center">

<img src="docs/assets/logo.svg" alt="JomSpin Logo" width="110" height="110" />

# JomSpin `v1.6.2`

**Native Desktop Lucky Draw & Slot-Wheel System**  
*Edisi Biasa (Vintage Poster) & Special Edition (Travel Journal) — Powered by Go, Win32 WebView2, Next.js 16 & SQLite*

[![Latest Release](https://img.shields.io/badge/Release-v1.6.2-FCC68A?style=for-the-badge&logo=github&logoColor=2B180A&labelColor=2B180A)](https://github.com/MoonWIRaja/JomSpin/releases/tag/v1.6.2)
[![Live Showcase Web](https://img.shields.io/badge/Live_Showcase-Scroll--Craft_Web-0072BC?style=for-the-badge&logo=googlechrome&logoColor=white&labelColor=2B180A)](https://moonwiraja.github.io/JomSpin/)
[![Platform](https://img.shields.io/badge/OS-Windows_%7C_macOS_%7C_Linux-5A3821?style=for-the-badge&labelColor=2B180A)](https://github.com/MoonWIRaja/JomSpin/releases/latest)
[![Backend](https://img.shields.io/badge/Engine-Go_1.26_%2B_SQLite-E59843?style=for-the-badge&logo=go&logoColor=2B180A&labelColor=2B180A)](#architecture--tech-stack)

[**🌐 Open Interactive Web Showcase**](https://moonwiraja.github.io/JomSpin/) · [**⬇️ Download Installers (`v1.6.2`)**](https://github.com/MoonWIRaja/JomSpin/releases/tag/v1.6.2) · [**📖 How to Use**](#-how-to-use-panduan-penggunaan) · [**🛠️ Build from Source**](#️-building-from-source)

</div>

---

## 🎬 Live Application Walkthrough (Video & Preview)

> **Tonton JomSpin `v1.6.2` Beraksi:** Daripada menambah senarai nama peserta secara pukal (*Bulk Add*), memutar roda slot 49-langkah dengan fizik nyahpecutan, pengumuman pemenang bersama letusan konfeti, hinggalah ke sejarah pusingan (*Winners*) dan tetapan (*Settings*).

<div align="center">
  <a href="docs/assets/demo.mp4">
    <img src="docs/assets/demo.gif" alt="JomSpin v1.6.2 Live Walkthrough Demo" width="100%" />
  </a>
  <p><em>Klik animasi di atas untuk membuka video penuh <a href="docs/assets/demo.mp4"><code>docs/assets/demo.mp4</code></a> atau layari <a href="https://moonwiraja.github.io/JomSpin/">Laman Web Interaktif JomSpin</a> untuk mengawal video mengikut skrol (Scroll-Scrubbing).</em></p>
</div>

---

## ⬇️ Direct Downloads — GitHub Releases (`v1.6.2`)

Semua pemasang (*installers*) rasmi tersedia di halaman [**GitHub Releases `v1.6.2`**](https://github.com/MoonWIRaja/JomSpin/releases/tag/v1.6.2). Aplikasi berjalan secara **100% luar talian (*offline-first*)** tanpa memerlukan pelayar web luaran atau sambungan internet.

### Edisi Biasa (Vintage Poster)

| Platform | Muat Turun | Saiz |
| :--- | :--- | :--- |
| **🪟 Windows (x64)** | [**⬇️ `JomSpin_1.6.2_x64-setup.exe`**](https://github.com/MoonWIRaja/JomSpin/releases/download/v1.6.2/JomSpin_1.6.2_x64-setup.exe) | 4.7 MB |
| **🍎 macOS (Apple Silicon & Intel)** | [**⬇️ `JomSpin_1.6.2_universal.dmg`**](https://github.com/MoonWIRaja/JomSpin/releases/download/v1.6.2/JomSpin_1.6.2_universal.dmg) | 12.0 MB |
| **🐧 Linux (Debian/Ubuntu)** | [**⬇️ `JomSpin_1.6.2_amd64.deb`**](https://github.com/MoonWIRaja/JomSpin/releases/download/v1.6.2/JomSpin_1.6.2_amd64.deb) | 5.8 MB |

### Special Edition (Travel Journal)

Kod sumber: cabang [`special-edition`](https://github.com/MoonWIRaja/JomSpin/tree/special-edition)

<img src="docs/assets/se-03-winner-confetti.png" alt="JomSpin Special Edition" width="100%" />

| Platform | Muat Turun | Saiz |
| :--- | :--- | :--- |
| **🪟 Windows (x64)** | [**⬇️ `JomSpin_SE_x64-setup.exe`**](https://github.com/MoonWIRaja/JomSpin/releases/download/v1.6.2/JomSpin_SE_x64-setup.exe) | 4.9 MB |
| **🍎 macOS (Apple Silicon & Intel)** | [**⬇️ `JomSpin_SE_universal.dmg`**](https://github.com/MoonWIRaja/JomSpin/releases/download/v1.6.2/JomSpin_SE_universal.dmg) | 12.4 MB |
| **🐧 Linux (Debian/Ubuntu)** | [**⬇️ `JomSpin_SE_amd64.deb`**](https://github.com/MoonWIRaja/JomSpin/releases/download/v1.6.2/JomSpin_SE_amd64.deb) | 6.0 MB |

> Pasang satu edisi pada satu masa. Bila tukar edisi, aplikasi lama diganti tetapi senarai nama dan pemenang kekal.
> Di macOS, seret JomSpin ke Applications. Kalau disekat kali pertama, benarkan di **System Settings → Privacy & Security**.

---

## ✨ Ciri-Ciri Utama (Key Features)

1. **🪟 Tetingkap Desktop Asli (True Native Win32 WebView2)**
   - Tiada bar alamat URL `127.0.0.1`, tiada tab pelayar, dan tiada menu klik-kanan pelayar web.
   - Menyokong mod **Skrin Penuh Asli (Native Win32 Full Screen)** untuk tayangan projektor atau skrin LED dewan acara.
2. **🎰 Fizik Roda Slot 49-Langkah & Keadilan Kriptografi (`crypto/rand`)**
   - Setiap pusingan memilih pemenang secara adil di bahagian *backend* menggunakan penjana nombor rawak kriptografi Go (`crypto/rand`).
   - Animasi slot 3-baris (*atas, tengah, bawah*) dengan warna *Royal Blue* (`#0072BC`), lengkung nyahpecutan 4-fasa yang lancar tanpa gegaran (*zero-jitter*), dan bunyi gendang yang memuncak tepat pada nama pemenang.
3. **🎉 Sambutan Pemenang & Pengasingan Automatik**
   - Sebaik sahaja roda berhenti pada nama pemenang, konfeti pelbagai arah dan muzik kemenangan dimainkan secara automatik.
   - Pemenang terus ditandakan sebagai **DRAWN OUT** di dalam pangkalan data SQLite supaya tidak terpilih dua kali.
4. **📋 Pengurusan Senarai Nama Penuh (Single & Bulk Import)**
   - Tambah nama satu demi satu atau tampal ratusan nama sekali gus (*satu nama setiap baris*).
   - Dilengkapi carian masa nyata (*Real-Time Search*) dan penapis status **ALL**, **REMAINING**, dan **DRAWN**.
5. **🎨 Penyesuaian Acara (Custom Event Title & Wallpaper)**
   - Tukar tajuk utama acara (contohnya `MALAM APRESIASI 2026`) dan muat naik gambar latar belakang (*Wallpaper*) terus dari komputer anda.

---

## 📖 How to Use (Panduan Penggunaan Lengkap)

Berikut adalah panduan langkah demi langkah menggunakan setiap skrin di dalam **JomSpin `v1.6.2`**:

### 1. Pentas Utama (Main Spin Stage)
Apabila aplikasi dibuka, anda akan berada di pentas utama yang memaparkan tiga kad pembilang (**TOTAL NAMES**, **REMAINING**, **DRAWN OUT**) serta tetingkap mesin slot 3-baris di bahagian tengah.

![Main Spin Stage](docs/assets/01-hero-stage.png)

---

### 2. Menambah Senarai Nama Peserta (Add & Bulk Manage Names)
Klik butang **`Add Name`** di penjuru bawah kiri (atau **`+ ADD NAMES TO START`** jika senarai masih kosong) untuk membuka ruang kerja pengurusan peserta bersaiz penuh:
- **Add Name (Individu):** Taip nama peserta dan tekan **`Add`** atau kekunci `Enter`.
- **Bulk Add Names (Pukal):** Tampal senarai nama daripada Excel/CSV/Notepad (satu nama setiap baris) dan klik **`Add All Names`**, atau klik **`+ Load Sample Names`** untuk memuatkan nama contoh.
- **Name List (Kanan):** Cari nama menggunakan kotak carian, tapis mengikut status (`ALL`, `REMAINING`, `DRAWN`), atau padam nama tertentu.

![Manage Names Screen](docs/assets/04-manage-names.png)

---

### 3. Memulakan Pusingan Cabutan Bertuah (Spinning the Slot Reel)
Klik **`Back to Spin`** untuk kembali ke pentas utama, kemudian tekan butang **`SPIN NOW`** (atau tekan kekunci **`Spacebar`** pada papan kekunci):
- Tetingkap slot akan memutarkan 49 langkah nama secara menegak dengan baris bayang di atas dan bawah serta fokus nama berwarna biru diraja (*Royal Blue*) di tengah.

![Mid Spin Action](docs/assets/02-spinning-action.png)

---

### 4. Pengumuman Pemenang & Konfeti (Winner Celebration)
Apabila pusingan tamat (~4.1 saat), nama pemenang akan terkunci di dalam kotak penunjuk berlian tengah bersama letusan konfeti. Pembilang **REMAINING** akan berkurang sebanyak `1` dan **DRAWN OUT** akan bertambah sebanyak `1`.

![Winner Confetti Celebration](docs/assets/03-winner-confetti.png)

---

### 5. Menyemak Sejarah Pemenang (Winners History Modal)
Klik butang **`Winners`** di penjuru bawah kanan untuk melihat senarai penuh semua pemenang yang telah dicabut mengikut urutan pusingan (`Round #1`, `Round #2`, dan seterusnya).

![Winners History Modal](docs/assets/05-winners-history.png)

---

### 6. Tetapan Acara, Latar Belakang & Skrin Penuh (Settings Modal)
Klik butang **`Settings`** di penjuru atas kanan untuk mengubah suai aplikasi mengikut tema majlis anda:
- **Event Title:** Tukar tajuk besar di atas pentas utama.
- **Background Wallpaper:** Tampal URL gambar atau klik **`Upload Image`** untuk memilih fail gambar dari komputer anda.
- **Controls & Actions:** Hidupkan/matikan bunyi (**`Sound: ON/OFF`**), aktifkan **`Full Screen`** asli, atau tekan **`Reset Pool`** untuk mengembalikan semua peserta ke status belum dicabut.

![Settings Modal](docs/assets/06-settings-modal.png)

---

### 7. Pengesahan Reset Pool (Safe Pool Reset Confirmation)
Jika anda menekan **`Reset Pool`**, tetingkap pengesahan keselamatan akan dipaparkan terlebih dahulu bagi mengelakkan sejarah pusingan terpadam secara tidak sengaja semasa acara sedang berlangsung.

![Reset Pool Confirmation Modal](docs/assets/07-reset-pool-modal.png)

---

## 🌐 Interactive Scroll-Craft Web Showcase

Repositori ini turut menyertakan laman web pameran interaktif di dalam folder [`docs/`](docs/index.html) yang dibina menggunakan enjin [**Scroll-Craft**](https://github.com/nateherkai/scroll-craft):
- **Act 1 (`data-sc-act="scrub"`):** Video aplikasi sebenar (`docs/assets/demo.mp4`) yang bergerak mengikut tatalan skrol pengguna (*scroll-scrubbed video stage*) bersama tajuk kinetik.
- **Act 2 (`data-sc-act="pin"`):** Penceritaan 4-bab yang disematkan (*pinned multi-cue storytelling*) menerangkan seni bina dan fungsi JomSpin.
- **Act 3 (`data-sc-act="flow"`):** Pembilang statistik animasi (`data-sc-count`) dan **Simulator Web JomSpin Interaktif** yang boleh dimainkan terus di pelayar web.
- **Act 4 (`data-sc-act="pan"`):** Galeri rel mendatar (*horizontal panning rail*) dengan kad kecondongan 3D (`data-sc-tilt`) untuk kesemua 7 skrin aplikasi.
- **Act 5 (`data-sc-act="pin"`):** Hab muat turun rasmi dengan kesan lampu sorot (*spotlight*) dan butang magnetik (`data-sc-magnet`).

👉 **Layari Laman Web Langsung:** [**https://moonwiraja.github.io/JomSpin/**](https://moonwiraja.github.io/JomSpin/)

---

## 🏗️ Architecture & Tech Stack

```mermaid
flowchart LR
    subgraph Desktop["Native OS Window (JomSpin v1.6.2)"]
        WV["Win32 WebView2 / Native Window"]
        UI["Next.js 16 React 19 UI (Static Export)"]
        AUDIO["Web Audio API Synth + Canvas Confetti"]
    end

    subgraph Engine["Embedded Go 1.26 Backend"]
        API["REST API + //go:embed Static Server"]
        RNG["crypto/rand 49-Step Reel Generator"]
        DB[("SQLite WAL Database\njomspin.db")]
    end

    WV --> UI
    UI <-->|"Zero-Latency Loopback"| API
    UI --> AUDIO
    API --> RNG
    API <--> DB
```

- **Frontend (`frontend/`):** Next.js 16, React 19, Tailwind CSS v4, Framer Motion, Lucide Icons, Canvas Confetti, dan Web Audio API synthesizer.
- **Backend & Native Shell (`backend/`):** Go 1.26, `github.com/jchv/go-webview2` (Win32 native window + fullscreen binding), `modernc.org/sqlite` (CGO-free pure Go SQLite), dan `embed.FS`.
- **Cross-Platform Bundler (`toolbox/`):** Pembina pemasang automatik dalam Go yang menghasilkan pemasang Windows NSIS (`.exe`), macOS Universal Disk Image (`.dmg`), dan pakej Linux Debian (`.deb`) tanpa kebergantungan luaran.

---

## 🛠️ Building from Source

### Prasyarat (Prerequisites)
- **Go** `1.24+` (diuji pada Go `1.26`)
- **Node.js** `20+` & `npm`

### 1. Klon Repositori
```bash
git clone https://github.com/MoonWIRaja/JomSpin.git
cd JomSpin
```

### 2. Bina Antara Muka (Frontend Static Export)
```bash
cd frontend
npm install
npm run build
cd ..
```

### 3. Jalankan Secara Tempatan atau Bina Semua Pemasang (`dist/`)
```bash
# Jana ikon sumber Windows (.syso) dan bina pemasang Windows (.exe), macOS (.dmg) & Linux (.deb)
cd toolbox
go run gen_syso.go
go run build_installers.go
```
Semua fail pemasang yang siap dibina akan berada di dalam folder `dist/`:
- `dist/JomSpin_1.6.2_x64-setup.exe`
- `dist/JomSpin_1.6.2_universal.dmg`
- `dist/JomSpin_1.6.2_amd64.deb`

---

## 📄 License

Diedarkan di bawah lesen MIT. Dibangunkan dengan teliti oleh [**MoonWIRaja**](https://github.com/MoonWIRaja).
