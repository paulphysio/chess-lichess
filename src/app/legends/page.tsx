import type { Metadata } from "next";
import { LegendsView } from "@/components/legends/LegendsView";

export const metadata: Metadata = {
  title: "Legends",
  description: "The greatest chess games ever played by Tal, Fischer, Kasparov, Morphy and more, ranked by Stockfish accuracy. Replay them or guess every move.",
};

export default function Page() {
  return <LegendsView />;
}
