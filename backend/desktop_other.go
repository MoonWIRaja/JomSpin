//go:build !windows

package main

func runDesktopApp(url string) {
	cmd := launchBrowserAppFallback(url)
	if cmd != nil {
		_ = cmd.Wait()
	} else {
		select {}
	}
}

