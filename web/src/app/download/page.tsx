import type { Metadata } from "next";
import { PageIntro, StoreAvailability } from "@/components/content";

export const metadata: Metadata = { title: "Download App", description: "Check availability for ReFind AI on Android and iOS." };

export default function DownloadPage() {
  return (
    <div className="shell page-stack">
      <PageIntro title="Download the ReFind AI app">ReFind AI is coming to Android and iOS.</PageIntro>
      <section className="reading-panel">
        <h2>App availability</h2>
        <p>Both apps are in development. Official Google Play and App Store links will be listed here when they’re available.</p>
        <StoreAvailability />
      </section>
    </div>
  );
}
