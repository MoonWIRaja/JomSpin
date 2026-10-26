// toolbox/generate_assets.go
// Generates crisp geometric Neo-Brutalist + Soft-Morphism PNG, multi-size ICO, macOS ICNS,
// and NSIS Installer Sidebar/Header BMP graphics for JomSpin.
package main

import (
	"bytes"
	"encoding/binary"
	"image"
	"image/color"
	"image/png"
	"math"
	"os"
	"path/filepath"
)

var (
	colInk        = color.NRGBA{5, 19, 41, 255}     // #051329 (Deep Navy / Ink)
	colMintBg     = color.NRGBA{253, 246, 234, 255} // #FDF6EA (Warm Parchment Cream)
	colMintSoft   = color.NRGBA{247, 234, 214, 255} // #F7EAD6 (Soft Vintage Sand)
	colMatchaTop  = color.NRGBA{252, 198, 138, 255} // #FCC68A (Warm Peach Gold)
	colMatchaMid  = color.NRGBA{244, 179, 108, 255} // #F4B36C (Amber Tan)
	colMatchaBot  = color.NRGBA{229, 152, 67, 255}  // #E59843 (Warm Terracotta Gold)
	colMatchaDark = color.NRGBA{90, 56, 33, 255}    // #5A3821 (Rich Espresso Brown)
	colPinkTop    = color.NRGBA{30, 111, 217, 255}  // #1E6FD9 (MESRC Royal Blue)
	colPinkBot    = color.NRGBA{10, 46, 92, 255}    // #0A2E5C (MESRC Deep Navy)
)

func lerpColor(a, b color.NRGBA, t float64) color.NRGBA {
	if t < 0 {
		t = 0
	}
	if t > 1 {
		t = 1
	}
	return color.NRGBA{
		R: uint8(float64(a.R)*(1-t) + float64(b.R)*t),
		G: uint8(float64(a.G)*(1-t) + float64(b.G)*t),
		B: uint8(float64(a.B)*(1-t) + float64(b.B)*t),
		A: uint8(float64(a.A)*(1-t) + float64(b.A)*t),
	}
}

func blend(dst, src color.NRGBA, alpha float64) color.NRGBA {
	if alpha <= 0 {
		return dst
	}
	if alpha >= 1 && src.A == 255 {
		return src
	}
	sa := (float64(src.A) / 255.0) * alpha
	da := float64(dst.A) / 255.0
	outA := sa + da*(1-sa)
	if outA == 0 {
		return color.NRGBA{0, 0, 0, 0}
	}
	return color.NRGBA{
		R: uint8((float64(src.R)*sa + float64(dst.R)*da*(1-sa)) / outA),
		G: uint8((float64(src.G)*sa + float64(dst.G)*da*(1-sa)) / outA),
		B: uint8((float64(src.B)*sa + float64(dst.B)*da*(1-sa)) / outA),
		A: uint8(outA * 255),
	}
}

func sdfRoundRect(px, py, cx, cy, hw, hh, r float64) float64 {
	dx := math.Abs(px-cx) - (hw - r)
	dy := math.Abs(py-cy) - (hh - r)
	ox := math.Max(dx, 0)
	oy := math.Max(dy, 0)
	outside := math.Hypot(ox, oy)
	inside := math.Min(math.Max(dx, dy), 0)
	return outside + inside - r
}

func sdfSegment(px, py, ax, ay, bx, by, r float64) float64 {
	vx, vy := bx-ax, by-ay
	wx, wy := px-ax, py-ay
	l2 := vx*vx + vy*vy
	t := 0.0
	if l2 > 0 {
		t = math.Max(0, math.Min(1, (wx*vx+wy*vy)/l2))
	}
	dx := px - (ax + t*vx)
	dy := py - (ay + t*vy)
	return math.Hypot(dx, dy) - r
}

// Smooth bold geometric "JS" monogram using signed distance primitives
func sdfMonogramJS(px, py, s float64) float64 {
	stroke := 23.0 * s
	d := 1e9

	// Letter 'J'
	d = math.Min(d, sdfSegment(px, py, 148*s, 172*s, 224*s, 172*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 206*s, 172*s, 206*s, 300*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 206*s, 300*s, 172*s, 332*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 172*s, 332*s, 136*s, 304*s, stroke))

	// Letter 'S'
	d = math.Min(d, sdfSegment(px, py, 364*s, 174*s, 286*s, 174*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 286*s, 174*s, 274*s, 232*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 274*s, 232*s, 358*s, 266*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 358*s, 266*s, 346*s, 330*s, stroke))
	d = math.Min(d, sdfSegment(px, py, 346*s, 330*s, 268*s, 330*s, stroke))

	return d
}

func fillSDF(img *image.NRGBA, sdf func(x, y float64) float64, fill func(x, y float64) color.NRGBA, strokeW float64, strokeCol color.NRGBA) {
	b := img.Bounds()
	for y := b.Min.Y; y < b.Max.Y; y++ {
		for x := b.Min.X; x < b.Max.X; x++ {
			fx, fy := float64(x)+0.5, float64(y)+0.5
			d := sdf(fx, fy)
			if d < 1.2 {
				cur := img.NRGBAAt(x, y)
				cov := math.Max(0, math.Min(1, 0.5-d))
				c := fill(fx, fy)
				out := blend(cur, c, cov)
				if strokeW > 0 {
					sd := math.Abs(d+strokeW*0.5) - strokeW*0.5
					scov := math.Max(0, math.Min(1, 0.5-sd))
					out = blend(out, strokeCol, scov)
				}
				img.SetNRGBA(x, y, out)
			}
		}
	}
}

func renderIcon(size int) *image.NRGBA {
	img := image.NewNRGBA(image.Rect(0, 0, size, size))
	s := float64(size) / 512.0

	// 1. Neo-Brutalist Hard Offset Shadow
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 266*s, 266*s, 216*s, 216*s, 96*s)
	}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

	// 2. Main Matcha Green Soft-Morphic Tile
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 246*s, 246*s, 216*s, 216*s, 96*s)
	}, func(x, y float64) color.NRGBA {
		return lerpColor(colMatchaTop, colMatchaBot, (y-30*s)/(432*s))
	}, 22*s, colInk)

	// 3. Soft Morphic Inner Bevel Highlight
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 246*s, 246*s, 188*s, 188*s, 74*s)
	}, func(x, y float64) color.NRGBA { return color.NRGBA{0, 0, 0, 0} }, 5*s, color.NRGBA{255, 255, 255, 130})

	// 4. Inner Pink Offset Shadow + Pink Frame
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 256*s, 258*s, 168*s, 146*s, 54*s)
	}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 246*s, 248*s, 168*s, 146*s, 54*s)
	}, func(x, y float64) color.NRGBA {
		return lerpColor(colPinkTop, colPinkBot, (y-102*s)/(292*s))
	}, 18*s, colInk)

	// 5. Crisp Off-White Mint Center Display Well
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 246*s, 248*s, 136*s, 114*s, 36*s)
	}, func(x, y float64) color.NRGBA { return colMintBg }, 14*s, colInk)

	// 6. Bold "JS" Monogram Drop Shadow + Foreground
	fillSDF(img, func(x, y float64) float64 {
		return sdfMonogramJS(x-6*s, y-6*s, s)
	}, func(x, y float64) color.NRGBA { return colMatchaTop }, 0, colInk)

	fillSDF(img, func(x, y float64) float64 {
		return sdfMonogramJS(x, y, s)
	}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

	return img
}

func stampImage(dst *image.NRGBA, src *image.NRGBA, ox, oy int) {
	b := src.Bounds()
	for y := 0; y < b.Dy(); y++ {
		for x := 0; x < b.Dx(); x++ {
			dx, dy := ox+x, oy+y
			if dx >= 0 && dx < dst.Bounds().Dx() && dy >= 0 && dy < dst.Bounds().Dy() {
				sc := src.NRGBAAt(x, y)
				if sc.A > 0 {
					dc := dst.NRGBAAt(dx, dy)
					dst.SetNRGBA(dx, dy, blend(dc, sc, 1.0))
				}
			}
		}
	}
}

// Renders the 164x314 NSIS Welcome/Finish left sidebar in JomSpin's Neo-Brutalist Matcha/Mint/Pink palette
func renderNSISSidebar() *image.NRGBA {
	w, h := 164, 314
	img := image.NewNRGBA(image.Rect(0, 0, w, h))

	// 1. Soft Mint-to-Matcha vertical background with subtle Neo-Brutalist dot grid
	for y := 0; y < h; y++ {
		t := float64(y) / float64(h-1)
		bg := lerpColor(colMintBg, colMintSoft, t)
		for x := 0; x < w; x++ {
			c := bg
			// Subtle grid dots every 16px
			if (x%16 == 8) && (y%16 == 8) {
				c = lerpColor(bg, colMatchaBot, 0.28)
			}
			// Right-side Neo-Brutalist border line separating sidebar from content
			if x >= w-3 {
				c = colInk
			}
			img.SetNRGBA(x, y, c)
		}
	}

	// 2. Top decorative Matcha & Pink Neo-Brutalist card frame
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 85, 118, 62, 86, 22)
	}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 80, 113, 62, 86, 22)
	}, func(x, y float64) color.NRGBA {
		return lerpColor(colMatchaTop, colMatchaBot, (y-27)/172.0)
	}, 3.0, colInk)

	// 3. Stamp crisp 104x104 JomSpin icon centered inside the upper card
	icon := renderIcon(104)
	stampImage(img, icon, 28, 42)

	// 4. Pink accent pill badge below the icon inside the card
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 83, 173, 44, 12, 6)
	}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 80, 170, 44, 12, 6)
	}, func(x, y float64) color.NRGBA {
		return lerpColor(colPinkTop, colPinkBot, (x-36)/88.0)
	}, 2.5, colInk)

	// Three decorative slot-reel bars at the bottom of the sidebar
	bars := []struct {
		cy  float64
		col color.NRGBA
	}{
		{234, colMintBg},
		{258, colPinkTop},
		{282, colMatchaTop},
	}
	for _, br := range bars {
		fillSDF(img, func(x, y float64) float64 {
			return sdfRoundRect(x, y, 83, br.cy+3, 56, 8, 4)
		}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

		fillSDF(img, func(x, y float64) float64 {
			return sdfRoundRect(x, y, 80, br.cy, 56, 8, 4)
		}, func(x, y float64) color.NRGBA { return br.col }, 2.0, colInk)
	}

	return img
}

// Renders the 150x57 NSIS Header banner in JomSpin's Neo-Brutalist Matcha/Mint/Pink palette
func renderNSISHeader() *image.NRGBA {
	w, h := 150, 57
	img := image.NewNRGBA(image.Rect(0, 0, w, h))

	for y := 0; y < h; y++ {
		t := float64(y) / float64(h-1)
		bg := lerpColor(colMintBg, colMintSoft, t)
		for x := 0; x < w; x++ {
			c := bg
			if (x%12 == 6) && (y%12 == 6) {
				c = lerpColor(bg, colMatchaBot, 0.22)
			}
			img.SetNRGBA(x, y, c)
		}
	}

	// Decorative Pink + Matcha pill on the right with the 42x42 JomSpin icon
	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 96, 30, 44, 18, 9)
	}, func(x, y float64) color.NRGBA { return colInk }, 0, colInk)

	fillSDF(img, func(x, y float64) float64 {
		return sdfRoundRect(x, y, 93, 27, 44, 18, 9)
	}, func(x, y float64) color.NRGBA {
		return lerpColor(colMatchaTop, colMatchaBot, (x-49)/88.0)
	}, 2.0, colInk)

	icon := renderIcon(44)
	stampImage(img, icon, 96, 6)

	return img
}

// Writes an uncompressed 24-bit Windows BMP (required by NSIS MUI_WELCOMEFINISHPAGE_BITMAP / MUI_HEADERIMAGE_BITMAP)
func writeBMP24(path string, img *image.NRGBA) error {
	w := img.Bounds().Dx()
	h := img.Bounds().Dy()
	rowStride := (w*3 + 3) & ^3
	imgSize := rowStride * h
	fileSize := 14 + 40 + imgSize

	var buf bytes.Buffer
	// BITMAPFILEHEADER (14 bytes)
	buf.WriteString("BM")
	binary.Write(&buf, binary.LittleEndian, uint32(fileSize))
	binary.Write(&buf, binary.LittleEndian, uint16(0))
	binary.Write(&buf, binary.LittleEndian, uint16(0))
	binary.Write(&buf, binary.LittleEndian, uint32(14+40))

	// BITMAPINFOHEADER (40 bytes)
	binary.Write(&buf, binary.LittleEndian, uint32(40))
	binary.Write(&buf, binary.LittleEndian, int32(w))
	binary.Write(&buf, binary.LittleEndian, int32(h)) // positive = bottom-up DIB
	binary.Write(&buf, binary.LittleEndian, uint16(1))
	binary.Write(&buf, binary.LittleEndian, uint16(24)) // 24-bit BGR
	binary.Write(&buf, binary.LittleEndian, uint32(0))  // BI_RGB (uncompressed)
	binary.Write(&buf, binary.LittleEndian, uint32(imgSize))
	binary.Write(&buf, binary.LittleEndian, int32(2835))
	binary.Write(&buf, binary.LittleEndian, int32(2835))
	binary.Write(&buf, binary.LittleEndian, uint32(0))
	binary.Write(&buf, binary.LittleEndian, uint32(0))

	row := make([]byte, rowStride)
	for y := h - 1; y >= 0; y-- {
		for i := range row {
			row[i] = 0
		}
		for x := 0; x < w; x++ {
			c := img.NRGBAAt(x, y)
			row[x*3+0] = c.B
			row[x*3+1] = c.G
			row[x*3+2] = c.R
		}
		buf.Write(row)
	}

	if err := os.MkdirAll(filepath.Dir(path), 0755); err != nil {
		return err
	}
	return os.WriteFile(path, buf.Bytes(), 0644)
}

func writePNG(path string, img *image.NRGBA) error {
	f, err := os.Create(path)
	if err != nil {
		return err
	}
	defer f.Close()
	return png.Encode(f, img)
}

// Multi-resolution Windows .ico (16, 32, 48, 64, 128, 256)
func writeMultiICO(path string, sizes []int) error {
	type entry struct {
		size int
		data []byte
	}
	var entries []entry
	for _, sz := range sizes {
		im := renderIcon(sz)
		var buf bytes.Buffer
		if err := png.Encode(&buf, im); err != nil {
			return err
		}
		entries = append(entries, entry{size: sz, data: buf.Bytes()})
	}

	var ico bytes.Buffer
	binary.Write(&ico, binary.LittleEndian, uint16(0))
	binary.Write(&ico, binary.LittleEndian, uint16(1))
	binary.Write(&ico, binary.LittleEndian, uint16(len(entries)))

	offset := uint32(6 + 16*len(entries))
	for _, e := range entries {
		wByte := byte(e.size)
		hByte := byte(e.size)
		if e.size >= 256 {
			wByte = 0
			hByte = 0
		}
		ico.WriteByte(wByte)
		ico.WriteByte(hByte)
		ico.WriteByte(0)
		ico.WriteByte(0)
		binary.Write(&ico, binary.LittleEndian, uint16(1))
		binary.Write(&ico, binary.LittleEndian, uint16(32))
		binary.Write(&ico, binary.LittleEndian, uint32(len(e.data)))
		binary.Write(&ico, binary.LittleEndian, offset)
		offset += uint32(len(e.data))
	}

	for _, e := range entries {
		ico.Write(e.data)
	}
	return os.WriteFile(path, ico.Bytes(), 0644)
}

func writeICNS(path string) error {
	types := []struct {
		ostype string
		size   int
	}{
		{"ic07", 128},
		{"ic08", 256},
		{"ic09", 512},
	}
	var body bytes.Buffer
	for _, t := range types {
		im := renderIcon(t.size)
		var pbuf bytes.Buffer
		if err := png.Encode(&pbuf, im); err != nil {
			return err
		}
		pdata := pbuf.Bytes()
		body.WriteString(t.ostype)
		binary.Write(&body, binary.BigEndian, uint32(8+len(pdata)))
		body.Write(pdata)
	}
	var icns bytes.Buffer
	icns.WriteString("icns")
	binary.Write(&icns, binary.BigEndian, uint32(8+body.Len()))
	icns.Write(body.Bytes())
	return os.WriteFile(path, icns.Bytes(), 0644)
}

func main() {
	img512 := renderIcon(512)
	if err := writePNG("toolbox/logo.png", img512); err != nil {
		panic(err)
	}
	if err := writeMultiICO("toolbox/logo.ico", []int{16, 32, 48, 64, 128, 256}); err != nil {
		panic(err)
	}
	if err := writeICNS("toolbox/logo.icns"); err != nil {
		panic(err)
	}
	if err := writeBMP24("toolbox/nsis/sidebar.bmp", renderNSISSidebar()); err != nil {
		panic(err)
	}
	if err := writeBMP24("toolbox/nsis/header.bmp", renderNSISHeader()); err != nil {
		panic(err)
	}
	// Also sync to frontend/public so web/PWA icons match
	_ = writePNG("frontend/public/logo.png", img512)
	_ = writeMultiICO("frontend/public/favicon.ico", []int{16, 32, 48, 64})
}
