import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegendGameView } from "@/components/legends/LegendGameView";
import { LEGEND_GAMES, gameStat, legendOf } from "@/lib/legends";

export function generateStaticParams() {
  return LEGEND_GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/legends/[id]">): Promise<Metadata> {
  const { id } = await params;
  const g = LEGEND_GAMES.find((x) => x.id === id);
  if (!g) return {};
  const s = gameStat(g.id);
  const title = `${g.title} · ${legendOf(g.legend).name}`;
  const description = `${g.white} vs ${g.black}, ${g.event} ${g.year}.${s ? ` Stockfish accuracy ${s.acc.toFixed(1)}.` : ""} Replay it with a full engine review — or guess every move.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function Page({ params }: PageProps<"/legends/[id]">) {
  const { id } = await params;
  if (!LEGEND_GAMES.some((g) => g.id === id)) notFound();
  return <LegendGameView id={id} />;
}
