import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/content";

export const metadata: Metadata = { title: "Report a Lost Item" };

export default function ReportPage() {
  return <PlaceholderPage kind="lost" />;
}
