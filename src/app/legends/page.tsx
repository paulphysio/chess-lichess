import type { Metadata } from "next";
import { LegendsView } from "@/components/legends/LegendsView";

const description = "The greatest chess games ever played by Tal, Fischer, Kasparov, Morphy, Capablanca and more, ranked by Stockfish accuracy. Replay them or guess every move.";
export const metadata: Metadata = {
  title: "Legends",
  description,
  openGraph: { title: "The greatest chess games ever played", description },
  twitter: { card: "summary_large_image", title: "The greatest chess games ever played", description },
};

export default function Page() {
  return <LegendsView />;
}
