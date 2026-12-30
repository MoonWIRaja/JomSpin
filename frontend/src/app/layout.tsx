import type { Metadata } from "next";
import { Montserrat, JetBrains_Mono, Playfair_Display } from "next/font/google";
import "./globals.css";

const gothamFont = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-sans",
  display: "swap",
});

const journalSerif = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JomSpin — Around The World Travel Journal Edition",
  description:
    "Special Edition Around The World Travel Journal Lucky Draw Application powered by Go and Next.js.",
  icons: {
    icon: "/favicon.ico",
  },
};

/* Picks one scale for the whole page from the window size, before first paint.
   The design is drawn for 1360x920 (or 820x1000 when the window is upright);
   phones keep their own size and scroll normally. */
const fitScreen = `(function () {
  var root = document.documentElement;
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var ui = w < 640 ? 1 : Math.max(
      0.5,
      Math.min(w / 1360, h / 920),
      Math.min(w / 820, h / 1000)
    );
    root.style.setProperty("--ui", ui.toFixed(4));
    root.toggleAttribute("data-sm", w / ui >= 640);
    root.toggleAttribute("data-lg", w / ui >= 1024);
    root.toggleAttribute("data-fit", w / ui >= 1024 && h / ui >= 915);
  }
  fit();
  window.addEventListener("resize", fit);
})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${gothamFont.variable} ${journalSerif.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-[100dvh] selection:bg-[#102845] selection:text-[#F6EDD9]">
        <script dangerouslySetInnerHTML={{ __html: fitScreen }} />
        {children}
      </body>
    </html>
  );
}
