import type { Metadata } from "next";
import { Compare } from "@/components/compare/Compare";

export const metadata: Metadata = { title: "Compare players" };

export default async function ComparePage({ searchParams }: PageProps<"/compare">) {
  const sp = await searchParams;
  const a = typeof sp.a === "string" ? sp.a : undefined;
  const b = typeof sp.b === "string" ? sp.b : undefined;
  return <Compare initialA={a} initialB={b} />;
}
