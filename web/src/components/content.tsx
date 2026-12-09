import {
  Apple, BellRing, ClipboardPenLine, Globe2, HandHeart, Images, MapPin, MessageCircle,
  ScanSearch, Search, ShieldCheck, Smartphone, Sparkles,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "./ui/button";

const steps = [
  { icon: ClipboardPenLine, title: "File a report", text: "Describe what you lost or found, along with where and when it happened." },
  { icon: ScanSearch, title: "Look for matches", text: "AI will compare descriptions, photos, and location to surface likely matches." },
  { icon: BellRing, title: "Get an update", text: "Opt in to a notification when a possible match is found." },
  { icon: HandHeart, title: "Recover your item", text: "Verify ownership and arrange a handover with the finder." },
];

const features = [
  { icon: Sparkles, title: "Multimodal matching", text: "Compare item details across photos, text, and other report formats." },
  { icon: Images, title: "Visual and semantic search", text: "Look for similar appearances and descriptions, even when the wording differs." },
  { icon: MapPin, title: "Location-aware matching", text: "Use approximate places and reported times to narrow likely matches." },
  { icon: BellRing, title: "Automatic notifications", text: "Get opt-in updates when there’s a potential match." },
  { icon: MessageCircle, title: "Private communication", text: "Coordinate a recovery without publishing your contact information." },
  { icon: HandHeart, title: "Ownership verification", text: "Share distinguishing details privately for an authorized human review." },
  { icon: Globe2, title: "Multilingual access", text: "Use the planned service in English, Tamil, or Sinhala." },
  { icon: ShieldCheck, title: "Privacy protection", text: "Limit what appears publicly and keep sensitive recovery evidence private." },
];

export function Workflow() {
  return (
    <ol className="workflow-grid">
      {steps.map(({ icon: Icon, title, text }) => (
        <li key={title}>
          <div className="icon-tile"><Icon size={22} aria-hidden="true" /></div>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function Features() {
  return (
    <ul className="feature-grid">
      {features.map(({ icon: Icon, title, text }) => (
        <li key={title}>
          <div className="icon-tile"><Icon size={21} aria-hidden="true" /></div>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

export function StoreAvailability() {
  return (
    <ul className="store-list" aria-label="Mobile app availability">
      {[{ name: "Google Play", Icon: Smartphone }, { name: "App Store", Icon: Apple }].map(({ name, Icon }) => (
        <li key={name} className="store-card">
          <Icon size={23} aria-hidden="true" />
          <div><strong>{name}</strong><span>Coming Soon</span></div>
        </li>
      ))}
    </ul>
  );
}

export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page-intro">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

const placeholders = {
  lost: {
    title: "Report a lost item",
    intro: "Tell us what went missing so a future report can help connect you with the finder.",
    message: "Lost item reporting is in development. This page does not accept reports or personal information.",
    icon: ScanSearch,
  },
  found: {
    title: "Report a found item",
    intro: "Help a lost item get back to the person who owns it.",
    message: "Found item reporting is in development. This page does not accept reports or personal information.",
    icon: HandHeart,
  },
  search: {
    title: "Search for an item",
    intro: "Search will help you find public lost and found reports by description, item type, and approximate location.",
    message: "Search is in development. There are no live listings on this website yet.",
    icon: Search,
  },
} as const;

export function PlaceholderPage({ kind }: { kind: keyof typeof placeholders }) {
  const { icon: Icon, title, intro, message } = placeholders[kind];
  return (
    <div className="shell page-stack">
      <PageIntro title={title}>{intro}</PageIntro>
      <section className="notice-panel" aria-labelledby="development-title">
        <div className="icon-tile"><Icon size={24} aria-hidden="true" /></div>
        <h2 id="development-title">In development</h2>
        <p>{message}</p>
        <Button asChild variant="outline"><Link href="/how-it-works">See How It Works</Link></Button>
      </section>
    </div>
  );
}
