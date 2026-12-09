import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/content";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "About", description: "Learn why we are building ReFind AI." };

export default function AboutPage() {
  return (
    <div className="shell page-stack">
      <PageIntro title="About ReFind AI">We’re building a better way for owners and finders to reconnect.</PageIntro>
      <section className="reading-panel">
        <h2>Why lost items are so difficult to recover</h2>
        <p>Details often end up scattered across group chats, noticeboards, and local posts. Two people may describe the same item differently, or publish their reports in different places.</p>
        <h2>What we want to change</h2>
        <p>Our goal is to bring reports together and suggest likely matches based on descriptions, photos, time, and approximate location. A potential match would begin a private review and recovery process.</p>
        <Button asChild><Link href="/how-it-works">How It Works</Link></Button>
      </section>
    </div>
  );
}
