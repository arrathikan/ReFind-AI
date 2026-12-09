import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/content";

export const metadata: Metadata = { title: "Report a Found Item" };

export default function ReportPage() {
  return <PlaceholderPage kind="found" />;
}
