import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, Workflow } from "@/components/content";

export const metadata: Metadata = { title: "How It Works", description: "Explore the planned lost-item recovery workflow." };

export default function HowItWorksPage() {
  return (
    <div className="shell page-stack">
      <PageIntro title="How It Works">ReFind AI’s planned recovery process starts with a report and ends with an ownership check.</PageIntro>
      <section aria-labelledby="recovery">
        <h2 id="recovery" className="subheading">The recovery process</h2>
        <Workflow />
      </section>
      <section className="reading-panel">
        <h2>Who makes the ownership decision?</h2>
        <p>Owners will be able to share private evidence for an authorized human reviewer. A matching score will suggest a candidate for review. The reviewer makes the ownership decision.</p>
        <Link className="text-link" href="/privacy">Read the privacy principles</Link>
      </section>
    </div>
  );
}
