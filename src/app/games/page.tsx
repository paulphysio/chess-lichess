import type { Metadata } from "next";
import { MyGames } from "@/components/home/MyGames";

export const metadata: Metadata = { title: "My games" };

export default function Page() {
  return <MyGames />;
}
