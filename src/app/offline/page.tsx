import type { Metadata } from "next";

export const metadata: Metadata = { title: "Offline" };

export default function Offline() {
  return (
    <div className="mx-auto max-w-md px-6 py-28 text-center">
      <div className="font-display text-6xl italic text-gold">Offline</div>
      <h1 className="mt-4 text-2xl font-semibold">No connection right now.</h1>
      <p className="mt-2 text-muted">ChessLens needs the internet to load games from Chess.com and Lichess. Your saved puzzles and reviews are still on this device — reconnect and try again.</p>
      <a href="/" className="mt-8 inline-block rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-black">
        Try again
      </a>
    </div>
  );
}
