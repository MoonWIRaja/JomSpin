//go:build windows

package main

import (
	"path/filepath"
	"syscall"
	"unsafe"

	"github.com/jchv/go-webview2"
)

var (
	user32                  = syscall.NewLazyDLL("user32.dll")
	procShowWindow          = user32.NewProc("ShowWindow")
	procGetWindowLongPtrW   = user32.NewProc("GetWindowLongPtrW")
	procSetWindowLongPtrW   = user32.NewProc("SetWindowLongPtrW")
	procSetWindowPlacement  = user32.NewProc("SetWindowPlacement")
	procGetWindowPlacement  = user32.NewProc("GetWindowPlacement")
	procGetMonitorInfoW     = user32.NewProc("GetMonitorInfoW")
	procMonitorFromWindow   = user32.NewProc("MonitorFromWindow")
	procSetWindowPos        = user32.NewProc("SetWindowPos")
)

const (
	swMaximize              = 3
	wsOverlappedWin         = 0x00CF0000
	wsPopup                 = 0x80000000
	wsVisible               = 0x10000000
	monitorDefaultToNearest = 2
	swpFrameChanged         = 0x0020
	swpNoOwnerZOrder        = 0x0200
	swpNoZOrder             = 0x0004
)

var gwlStyleIdx = -16

type rect struct {
	Left, Top, Right, Bottom int32
}

type point struct {
	X, Y int32
}

type windowPlacement struct {
	Length           uint32
	Flags            uint32
	ShowCmd          uint32
	PtMinPosition    point
	PtMaxPosition    point
	RcNormalPosition rect
}

type monitorInfo struct {
	CbSize    uint32
	RcMonitor rect
	RcWork    rect
	DwFlags   uint32
}

func runDesktopApp(url string) {
	dataPath := filepath.Join(defaultDataDir(), "webview2-data")
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  dataPath,
		WindowOptions: webview2.WindowOptions{
			Title:  "JomSpin",
			Width:  1360,
			Height: 860,
			IconId: 1,
			Center: true,
		},
	})
	if w == nil {
		// Fallback if WebView2 runtime is missing on an older system
		launchBrowserAppFallback(url)
		return
	}
	defer w.Destroy()

	hwnd := uintptr(w.Window())
	if hwnd != 0 {
		procShowWindow.Call(hwnd, swMaximize)
	}

	isFrameless := false
	var savedStyle uintptr
	var savedPlacement windowPlacement
	savedPlacement.Length = uint32(unsafe.Sizeof(savedPlacement))

	_ = w.Bind("jomspinToggleFullscreen", func() bool {
		w.Dispatch(func() {
			if hwnd == 0 {
				return
			}
			if !isFrameless {
				savedStyle, _, _ = procGetWindowLongPtrW.Call(hwnd, uintptr(gwlStyleIdx))
				procGetWindowPlacement.Call(hwnd, uintptr(unsafe.Pointer(&savedPlacement)))

				hMon, _, _ := procMonitorFromWindow.Call(hwnd, monitorDefaultToNearest)
				var mi monitorInfo
				mi.CbSize = uint32(unsafe.Sizeof(mi))
				r, _, _ := procGetMonitorInfoW.Call(hMon, uintptr(unsafe.Pointer(&mi)))
				if r != 0 {
					newStyle := (savedStyle &^ uintptr(wsOverlappedWin)) | uintptr(wsPopup|wsVisible)
					procSetWindowLongPtrW.Call(hwnd, uintptr(gwlStyleIdx), newStyle)
					w := mi.RcMonitor.Right - mi.RcMonitor.Left
					h := mi.RcMonitor.Bottom - mi.RcMonitor.Top
					procSetWindowPos.Call(
						hwnd,
						0,
						uintptr(mi.RcMonitor.Left),
						uintptr(mi.RcMonitor.Top),
						uintptr(w),
						uintptr(h),
						swpNoOwnerZOrder|swpFrameChanged,
					)
					isFrameless = true
				}
			} else {
				procSetWindowLongPtrW.Call(hwnd, uintptr(gwlStyleIdx), savedStyle)
				procSetWindowPlacement.Call(hwnd, uintptr(unsafe.Pointer(&savedPlacement)))
				procSetWindowPos.Call(hwnd, 0, 0, 0, 0, 0, 0x0001|0x0002|swpNoZOrder|swpNoOwnerZOrder|swpFrameChanged)
				isFrameless = false
			}
		})
		return !isFrameless
	})

	w.Navigate(url)
	w.Run()
}

