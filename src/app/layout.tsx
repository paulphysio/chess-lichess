import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Nav } from "@/components/Nav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const display = Instrument_Serif({ variable: "--font-display", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "ChessLens — Chess.com & Lichess stats", template: "%s · ChessLens" },
  description:
    "Deep, beautiful statistics for any Chess.com or Lichess player: rating history, openings, habits, streaks, insights and an interactive game replayer.",
};

export const viewport: Viewport = { themeColor: "#090a0c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="backdrop" aria-hidden />
        <Nav />
        <main className="flex-1">{children}</main>
        <footer className="mx-auto w-full max-w-7xl px-4 sm:px-6 py-10 text-xs text-faint flex flex-wrap gap-x-6 gap-y-2 justify-between">
          <span>ChessLens — data from the public Chess.com and Lichess APIs.</span>
          <span>Not affiliated with Chess.com or Lichess.</span>
        </footer>
      </body>
    </html>
  );
}
