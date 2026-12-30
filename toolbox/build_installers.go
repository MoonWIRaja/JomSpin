// toolbox/build_installers.go
// Builds clean JomSpin v1.6.2 cross-platform installers in dist/:
// 1. Windows NSIS Setup: dist/JomSpin_1.6.2_x64-setup.exe
// 2. macOS Disk Image:   dist/JomSpin_1.6.2_universal.dmg (with .VolumeIcon.icns + JomSpin.app/Contents/Resources/logo.icns)
// 3. Linux Debian:       dist/JomSpin_1.6.2_amd64.deb (with multi-size hicolor icons + postinst gtk-update-icon-cache)
package main

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"fmt"
	"image"
	"image/png"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"github.com/kdomanski/iso9660"
	"github.com/nfnt/resize"
)

func must(err error) {
	if err != nil {
		panic(err)
	}
}

func runCmd(env map[string]string, dir string, name string, args ...string) {
	cmd := exec.Command(name, args...)
	cmd.Dir = dir
	cmd.Env = os.Environ()
	for k, v := range env {
		cmd.Env = append(cmd.Env, k+"="+v)
	}
	cmd.Stdout = os.Stdout
	cmd.Stderr = os.Stderr
	fmt.Printf(">> [%s] %s %s\n", dir, name, strings.Join(args, " "))
	must(cmd.Run())
}

func copyDir(src, dst string) error {
	return filepath.Walk(src, func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, err := filepath.Rel(src, path)
		if err != nil {
			return err
		}
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, 0755)
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		return os.WriteFile(target, data, 0644)
	})
}

func resizePNG(pngBytes []byte, size uint) ([]byte, error) {
	img, err := png.Decode(bytes.NewReader(pngBytes))
	if err != nil {
		return nil, err
	}
	scaled := resize.Resize(size, size, img, resize.Lanczos3)
	var out bytes.Buffer
	if err := png.Encode(&out, scaled); err != nil {
		return nil, err
	}
	return out.Bytes(), nil
}

func buildDebPackage(debPath string, linuxBinPath string, logoPngPath string, logoSvgPath string) error {
	binData, err := os.ReadFile(linuxBinPath)
	if err != nil {
		return err
	}
	pngData, err := os.ReadFile(logoPngPath)
	if err != nil {
		return err
	}
	svgData, err := os.ReadFile(logoSvgPath)
	if err != nil {
		return err
	}

	desktopEntry := `[Desktop Entry]
Version=1.5
Name=JomSpin
GenericName=Lucky Draw Application
Comment=JomSpin Lucky Draw Desktop Application
Exec=/usr/local/bin/jomspin
Icon=jomspin
Terminal=false
Type=Application
Categories=Utility;Office;Game;
StartupWMClass=JomSpin
StartupNotify=true
`

	postinstScript := `#!/bin/sh
set -e
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
    gtk-update-icon-cache -f -t /usr/share/icons/hicolor || true
fi
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database -q /usr/share/applications || true
fi
exit 0
`

	controlContent := fmt.Sprintf(`Package: jomspin
Version: 1.6.2
Section: utils
Priority: optional
Architecture: amd64
Installed-Size: %d
Maintainer: JomSpin <team@jomspin.local>
Description: JomSpin Lucky Draw Desktop Application
 Lucky draw application built with Go, SQLite, and Next.js.
`, (len(binData)+len(pngData))/1024+32)

	var ctrlBuf bytes.Buffer
	ctrlGz := gzip.NewWriter(&ctrlBuf)
	ctrlTar := tar.NewWriter(ctrlGz)
	now := time.Now()
	writeCtrlFile := func(name string, mode int64, body string) error {
		if err := ctrlTar.WriteHeader(&tar.Header{
			Name:    name,
			Mode:    mode,
			Size:    int64(len(body)),
			ModTime: now,
		}); err != nil {
			return err
		}
		_, err := ctrlTar.Write([]byte(body))
		return err
	}
	if err := writeCtrlFile("./control", 0644, controlContent); err != nil {
		return err
	}
	if err := writeCtrlFile("./postinst", 0755, postinstScript); err != nil {
		return err
	}
	_ = ctrlTar.Close()
	_ = ctrlGz.Close()

	var dataBuf bytes.Buffer
	dataGz := gzip.NewWriter(&dataBuf)
	dataTar := tar.NewWriter(dataGz)

	addTarFile := func(name string, mode int64, content []byte) error {
		if err := dataTar.WriteHeader(&tar.Header{
			Name:    name,
			Mode:    mode,
			Size:    int64(len(content)),
			ModTime: now,
		}); err != nil {
			return err
		}
		_, err := dataTar.Write(content)
		return err
	}

	if err := addTarFile("./usr/local/bin/jomspin", 0755, binData); err != nil {
		return err
	}
	if err := addTarFile("./usr/share/applications/jomspin.desktop", 0644, []byte(desktopEntry)); err != nil {
		return err
	}
	// Multi-resolution Linux desktop icons + pixmaps so GNOME/KDE/XFCE/Ubuntu Software Center always show the icon
	for _, sz := range []uint{32, 48, 64, 128, 256, 512} {
		var iconBytes []byte
		if sz == 512 {
			iconBytes = pngData
		} else {
			iconBytes, err = resizePNG(pngData, sz)
			if err != nil {
				return err
			}
		}
		p := fmt.Sprintf("./usr/share/icons/hicolor/%dx%d/apps/jomspin.png", sz, sz)
		if err := addTarFile(p, 0644, iconBytes); err != nil {
			return err
		}
	}
	if err := addTarFile("./usr/share/icons/hicolor/scalable/apps/jomspin.svg", 0644, svgData); err != nil {
		return err
	}
	if err := addTarFile("./usr/share/pixmaps/jomspin.png", 0644, pngData); err != nil {
		return err
	}

	_ = dataTar.Close()
	_ = dataGz.Close()

	var ar bytes.Buffer
	ar.WriteString("!<arch>\n")

	writeArMember := func(name string, data []byte) {
		header := fmt.Sprintf("%-16s%-12d%-6d%-6d%-8s%-10d`\n",
			name, now.Unix(), 0, 0, "100644", len(data))
		ar.WriteString(header)
		ar.Write(data)
		if len(data)%2 != 0 {
			ar.WriteByte('\n')
		}
	}

	writeArMember("debian-binary", []byte("2.0\n"))
	writeArMember("control.tar.gz", ctrlBuf.Bytes())
	writeArMember("data.tar.gz", dataBuf.Bytes())

	return os.WriteFile(debPath, ar.Bytes(), 0644)
}

func buildMacOSDMG(dmgPath string, darwinArm64Path string, darwinAmd64Path string, logoIcnsPath string) error {
	armData, err := os.ReadFile(darwinArm64Path)
	if err != nil {
		return err
	}
	amdData, err := os.ReadFile(darwinAmd64Path)
	if err != nil {
		return err
	}
	icnsData, err := os.ReadFile(logoIcnsPath)
	if err != nil {
		return err
	}

	infoPlist := `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleExecutable</key>
	<string>JomSpin</string>
	<key>CFBundleIconFile</key>
	<string>logo.icns</string>
	<key>CFBundleIdentifier</key>
	<string>org.jomspin.desktop</string>
	<key>CFBundleName</key>
	<string>JomSpin</string>
	<key>CFBundleDisplayName</key>
	<string>JomSpin</string>
	<key>CFBundlePackageType</key>
	<string>APPL</string>
	<key>CFBundleShortVersionString</key>
	<string>1.6.2</string>
	<key>CFBundleVersion</key>
	<string>1.6.2</string>
	<key>LSMinimumSystemVersion</key>
	<string>11.0</string>
	<key>NSHighResolutionCapable</key>
	<true/>
</dict>
</plist>
`

	launcherSh := `#!/usr/bin/env bash
DIR="$(cd "$(dirname "$0")" && pwd)"
ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  exec "$DIR/JomSpin-arm64" "$@"
else
  exec "$DIR/JomSpin-amd64" "$@"
fi
`

	installCommand := `#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
echo "Installing JomSpin.app (v1.6.2) to /Applications..."
rm -rf "/Applications/JomSpin.app"
cp -R "$DIR/JomSpin.app" "/Applications/JomSpin.app"
chmod +x "/Applications/JomSpin.app/Contents/MacOS/JomSpin"
chmod +x "/Applications/JomSpin.app/Contents/MacOS/JomSpin-arm64"
chmod +x "/Applications/JomSpin.app/Contents/MacOS/JomSpin-amd64"
xattr -cr "/Applications/JomSpin.app" 2>/dev/null || true
echo "JomSpin v1.6.2 installed in /Applications/JomSpin.app! Opening now..."
open "/Applications/JomSpin.app"
`

	if runtime.GOOS == "darwin" {
		return buildNativeDMG(dmgPath, darwinArm64Path, darwinAmd64Path, icnsData, infoPlist, installCommand)
	}

	writer, err := iso9660.NewWriter()
	if err != nil {
		return err
	}
	defer writer.Cleanup()

	addFile := func(targetPath string, data []byte) error {
		return writer.AddFile(bytes.NewReader(data), targetPath)
	}

	// Custom volume icon (.VolumeIcon.icns) at root of DMG + inside JomSpin.app bundle
	if err := addFile("/.VolumeIcon.icns", icnsData); err != nil {
		return err
	}
	if err := addFile("/JomSpin.app/Contents/Info.plist", []byte(infoPlist)); err != nil {
		return err
	}
	if err := addFile("/JomSpin.app/Contents/Resources/logo.icns", icnsData); err != nil {
		return err
	}
	if err := addFile("/JomSpin.app/Contents/MacOS/JomSpin", []byte(launcherSh)); err != nil {
		return err
	}
	if err := addFile("/JomSpin.app/Contents/MacOS/JomSpin-arm64", armData); err != nil {
		return err
	}
	if err := addFile("/JomSpin.app/Contents/MacOS/JomSpin-amd64", amdData); err != nil {
		return err
	}
	if err := addFile("/Install-JomSpin.command", []byte(installCommand)); err != nil {
		return err
	}

	outFile, err := os.Create(dmgPath)
	if err != nil {
		return err
	}
	defer outFile.Close()

	return writer.WriteTo(outFile, "JomSpin")
}

// buildNativeDMG uses Apple's own tools: one universal binary, a signed bundle
// (ad-hoc, not notarised) and an Applications shortcut to drag the app onto.
func buildNativeDMG(dmgPath, arm64Path, amd64Path string, icns []byte, infoPlist, installCommand string) error {
	root, err := os.MkdirTemp("", "jomspin-dmg-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(root)

	app := filepath.Join(root, "JomSpin.app")
	binary := filepath.Join(app, "Contents", "MacOS", "JomSpin")
	must(os.MkdirAll(filepath.Dir(binary), 0755))
	must(os.MkdirAll(filepath.Join(app, "Contents", "Resources"), 0755))
	must(os.WriteFile(filepath.Join(app, "Contents", "Info.plist"), []byte(infoPlist), 0644))
	must(os.WriteFile(filepath.Join(app, "Contents", "Resources", "logo.icns"), icns, 0644))
	runCmd(nil, ".", "lipo", "-create", "-output", binary, arm64Path, amd64Path)
	must(os.Chmod(binary, 0755))
	runCmd(nil, ".", "codesign", "--force", "--sign", "-", app)

	// The binary is universal here, so there are no per-chip files to chmod
	var lines []string
	for _, line := range strings.Split(installCommand, "\n") {
		if !strings.Contains(line, "JomSpin-arm64") && !strings.Contains(line, "JomSpin-amd64") {
			lines = append(lines, line)
		}
	}
	must(os.WriteFile(filepath.Join(root, "Install-JomSpin.command"), []byte(strings.Join(lines, "\n")), 0755))
	must(os.WriteFile(filepath.Join(root, ".VolumeIcon.icns"), icns, 0644))
	must(os.Symlink("/Applications", filepath.Join(root, "Applications")))
	runCmd(nil, ".", "hdiutil", "create", "-quiet", "-ov", "-volname", "JomSpin", "-srcfolder", root, "-format", "UDZO", dmgPath)
	return nil
}

// Keep unused image import referenced
var _ image.Image

func main() {
	// Clean all old / duplicate files in dist/
	_ = os.RemoveAll("../dist")
	must(os.MkdirAll("../dist", 0755))

	// 1. Sync frontend/out into backend/ui
	fmt.Println("1. Copying compiled Next.js static export into backend/ui...")
	_ = os.RemoveAll("../backend/ui")
	must(copyDir("../frontend/out", "../backend/ui"))

	// 2. Compile temporary Windows binary with embedded icon, then build NSIS Setup v1.6.2 and remove temporary binary
	fmt.Println("2. Compiling Windows x64 binary & building NSIS Setup Wizard (dist/JomSpin_1.6.2_x64-setup.exe)...")
	winBin := filepath.Join("..", "dist", "JomSpin.exe")
	runCmd(
		map[string]string{"GOOS": "windows", "GOARCH": "amd64", "CGO_ENABLED": "0"},
		"../backend",
		"go", "build", "-ldflags=-s -w -H=windowsgui", "-o", winBin, ".",
	)

	// Windows uses Tauri's NSIS copy. macOS and Linux use makensis from PATH, with
	// NSIS_PLUGINS_DIR pointing at the folder that holds nsis_tauri_utils.dll.
	makensis := filepath.Join(os.Getenv("LOCALAPPDATA"), "tauri", "NSIS", "makensis.exe")
	if runtime.GOOS != "windows" {
		makensis = "makensis"
	}
	nsisArgs := []string{"installer.nsi"}
	if dir := os.Getenv("NSIS_PLUGINS_DIR"); dir != "" {
		nsisArgs = []string{"-DADDITIONALPLUGINSPATH=" + dir, "installer.nsi"}
	}
	var nsisEnv map[string]string
	if runtime.GOOS != "windows" {
		nsisEnv = map[string]string{"LC_ALL": "en_US.UTF-8"} // makensis crashes without a UTF-8 locale
	}
	runCmd(nsisEnv, "nsis", makensis, nsisArgs...)
	_ = os.Remove(winBin)

	// 3. Compile macOS Universal Binaries & package macOS .dmg Disk Image (with native .icns icon)
	fmt.Println("3. Building macOS Universal Disk Image (dist/JomSpin_1.6.2_universal.dmg)...")
	macArmBin := filepath.Join("..", "dist", ".tmp-darwin-arm64")
	macAmdBin := filepath.Join("..", "dist", ".tmp-darwin-amd64")
	runCmd(
		map[string]string{"GOOS": "darwin", "GOARCH": "arm64", "CGO_ENABLED": "0"},
		"../backend",
		"go", "build", "-ldflags=-s -w", "-o", macArmBin, ".",
	)
	runCmd(
		map[string]string{"GOOS": "darwin", "GOARCH": "amd64", "CGO_ENABLED": "0"},
		"../backend",
		"go", "build", "-ldflags=-s -w", "-o", macAmdBin, ".",
	)
	must(buildMacOSDMG(
		filepath.Join("..", "dist", "JomSpin_1.6.2_universal.dmg"),
		macArmBin,
		macAmdBin,
		"logo.icns",
	))
	_ = os.Remove(macArmBin)
	_ = os.Remove(macAmdBin)

	// 4. Compile Linux x64 Binary & package .deb installer v1.6.2
	fmt.Println("4. Building Linux Debian Installer (dist/JomSpin_1.6.2_amd64.deb)...")
	linuxBin := filepath.Join("..", "dist", ".tmp-linux-amd64")
	runCmd(
		map[string]string{"GOOS": "linux", "GOARCH": "amd64", "CGO_ENABLED": "0"},
		"../backend",
		"go", "build", "-ldflags=-s -w", "-o", linuxBin, ".",
	)
	must(buildDebPackage(
		filepath.Join("..", "dist", "JomSpin_1.6.2_amd64.deb"),
		linuxBin,
		"logo.png",
		"logo.svg",
	))
	_ = os.Remove(linuxBin)

	fmt.Println("Done! Clean v1.6.2 installers in dist/:")
}
