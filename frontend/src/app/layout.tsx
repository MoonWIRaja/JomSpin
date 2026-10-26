import type { Metadata } from "next";
import { Montserrat, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const gothamFont = Montserrat({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JomSpin — Lucky Draw System",
  description:
    "Modern Lucky Draw Application powered by Go and Next.js.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${gothamFont.variable} ${jetbrains.variable}`}>
      <body className="min-h-[100dvh] selection:bg-[#5A3821] selection:text-[#FDF6EA]">
        {children}
      </body>
    </html>
  );
}
