import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { BottomNav, TopBar } from "@/components/shell/Shell";
import { SwRegister } from "@/components/shell/SwRegister";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: { default: "ChessLens — review, train and improve", template: "%s · ChessLens" },
  description:
    "Free game review with Stockfish, puzzles built from your own mistakes, a personal coach and deep stats for any Chess.com or Lichess player.",
  appleWebApp: { capable: true, title: "ChessLens", statusBarStyle: "black-translucent" },
  applicationName: "ChessLens",
  openGraph: { type: "website", siteName: "ChessLens", title: "ChessLens — think like a grandmaster", description: "Free engine reviews of every game, a personal coach and puzzles built from your own mistakes." },
  twitter: { card: "summary_large_image", title: "ChessLens — think like a grandmaster", description: "Free engine reviews of every game, a personal coach and puzzles built from your own mistakes." },
};

export const viewport: Viewport = { themeColor: "#0b0c0e", viewportFit: "cover", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <div className="glow" aria-hidden />
        <SwRegister />
        <TopBar />
        <main className="pb-nav flex-1">{children}</main>
        <footer className="mx-auto hidden w-full max-w-6xl justify-between gap-4 px-6 pb-10 text-xs text-faint md:flex">
          <span>ChessLens · data from the public Chess.com and Lichess APIs · analysis by Stockfish (GPLv3)</span>
          <span>Not affiliated with Chess.com or Lichess.</span>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
