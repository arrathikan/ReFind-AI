import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/content";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return <PlaceholderPage kind="search" />;
}
