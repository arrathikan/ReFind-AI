import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageIntro } from "@/components/content";
import { LiveServiceNotice, ServiceNotice } from "@/components/service-notice";

export const metadata: Metadata = { title: "Contact", description: "Find support availability and current service status." };

export default function ContactPage() {
  return (
    <div className="shell page-stack">
      <PageIntro title="Contact">We’ll publish official support channels here when they’re available.</PageIntro>
      <section className="reading-panel">
        <h2>Learn about the project</h2>
        <p>For now, you can read about how reporting and recovery are planned to work.</p>
        <Link className="text-link" href="/how-it-works">How It Works</Link>
      </section>
      <Suspense fallback={<ServiceNotice state="loading" />}>
        <LiveServiceNotice />
      </Suspense>
    </div>
  );
}
