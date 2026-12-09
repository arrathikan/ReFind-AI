import type { Metadata } from "next";
import { PageIntro } from "@/components/content";

export const metadata: Metadata = { title: "Privacy", description: "Read ReFind AI’s planned privacy principles." };

export default function PrivacyPage() {
  return (
    <div className="shell page-stack">
      <PageIntro title="Privacy">Our planned privacy principles will guide how reports, evidence, and recovery details are handled.</PageIntro>
      <section className="reading-panel">
        <h2>Privacy principles</h2>
        <ul>
          <li>Collect the item details necessary for matching and recovery.</li>
          <li>Show approximate locations and a limited set of report details publicly.</li>
          <li>Keep ownership evidence and contact details private.</li>
          <li>Give users control over optional uses of their data and a way to request account deletion.</li>
        </ul>
        <p>The current website does not collect personal information through forms or use analytics tracking. A finalized production privacy policy is not yet available.</p>
      </section>
    </div>
  );
}
