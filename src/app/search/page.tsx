import type { Metadata } from "next";
import { Explore } from "@/components/home/Explore";

export const metadata: Metadata = { title: "Explore" };

export default function Page() {
  return <Explore />;
}
