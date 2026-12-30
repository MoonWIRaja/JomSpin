// toolbox/gen_syso.go
// Embeds toolbox/logo.ico (with primary Resource ID 1) and Windows DPI-aware version manifest into backend/rsrc_windows_amd64.syso
package main

import (
	"bytes"
	"os"

	"github.com/tc-hib/winres"
	"github.com/tc-hib/winres/version"
)

func main() {
	rs := winres.ResourceSet{}

	icoBytes, err := os.ReadFile("../toolbox/logo.ico")
	if err != nil {
		icoBytes, err = os.ReadFile("toolbox/logo.ico")
		if err != nil {
			panic(err)
		}
	}
	ico, err := winres.LoadICO(bytes.NewReader(icoBytes))
	if err != nil {
		panic(err)
	}
	// Set primary icon with ID 1 so Windows Explorer, Taskbar, and Desktop Shortcuts always use it first
	if err := rs.SetIcon(winres.ID(1), ico); err != nil {
		panic(err)
	}
	if err := rs.SetIcon(winres.Name("APPICON"), ico); err != nil {
		panic(err)
	}

	vi := version.Info{}
	vi.SetFileVersion("1.6.2.0")
	vi.SetProductVersion("1.6.2.0")
	_ = vi.Set(version.LangDefault, version.ProductName, "JomSpin")
	_ = vi.Set(version.LangDefault, version.FileDescription, "JomSpin Lucky Draw Application")
	_ = vi.Set(version.LangDefault, version.CompanyName, "JomSpin")
	_ = vi.Set(version.LangDefault, version.OriginalFilename, "JomSpin.exe")
	rs.SetVersionInfo(vi)

	rs.SetManifest(winres.AppManifest{
		ExecutionLevel:      winres.AsInvoker,
		DPIAwareness:        winres.DPIPerMonitorV2,
		UseCommonControlsV6: true,
	})

	f, err := os.Create("../backend/rsrc_windows_amd64.syso")
	if err != nil {
		f, err = os.Create("rsrc_windows_amd64.syso")
		if err != nil {
			panic(err)
		}
	}
	defer f.Close()
	if err := rs.WriteObject(f, winres.ArchAMD64); err != nil {
		panic(err)
	}
}
