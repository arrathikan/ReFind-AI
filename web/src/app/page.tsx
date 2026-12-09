import { HandHeart, ScanSearch, ShieldCheck, Smartphone } from "lucide-react";
import Link from "next/link";
import { Features, StoreAvailability, Workflow } from "@/components/content";
import { HeroArt } from "@/components/hero-art";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <>
      <section className="shell hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="kicker"><ScanSearch size={17} aria-hidden="true" /> Intelligent lost &amp; found</p>
          <h1 id="hero-title">Lost something?<br /> <span>Let&apos;s find it.</span></h1>
          <p className="hero-description">
            ReFind AI is designed to connect people who lose something with people who find it,
            using photos, descriptions, and location to uncover likely matches.
          </p>
          <div className="hero-actions">
            <Button asChild><Link href="/report/lost"><ScanSearch aria-hidden="true" /> Report Lost Item</Link></Button>
            <Button asChild variant="outline"><Link href="/report/found"><HandHeart aria-hidden="true" /> Report Found Item</Link></Button>
          </div>
          <Link href="/download" className="text-link hero-download"><Smartphone size={18} aria-hidden="true" /> Explore the mobile app</Link>
        </div>
        <HeroArt />
      </section>

      <section className="workflow-section" aria-labelledby="workflow-title">
        <div className="shell section-space">
          <div className="section-heading">
            <div><h2 id="workflow-title">How it will work</h2><p>Four steps from a missing item to a safer handover.</p></div>
            <Link className="text-link" href="/how-it-works">See the recovery process</Link>
          </div>
          <Workflow />
        </div>
      </section>

      <section className="shell section-space" aria-labelledby="features-title">
        <div className="section-heading">
          <div><h2 id="features-title">What we’re building</h2><p>Planned tools to help owners and finders reconnect.</p></div>
        </div>
        <Features />
      </section>

      <section className="shell mobile-section" aria-labelledby="mobile-title">
        <div className="mobile-banner">
          <div>
            <h2 id="mobile-title">Take ReFind AI with you.</h2>
            <p>Android and iOS apps are in development. Store links will appear once the apps are released.</p>
            <StoreAvailability />
            <Button asChild variant="light"><Link href="/download">Mobile app details</Link></Button>
          </div>
          <div className="phone-art" aria-hidden="true">
            <div className="phone-orbit" />
            <div className="phone"><div className="phone-camera" /><ScanSearch strokeWidth={1.35} /><div className="phone-bar" /></div>
          </div>
        </div>
      </section>

      <section className="shell section-space privacy-section" aria-labelledby="privacy-title">
        <div className="icon-tile"><ShieldCheck size={24} aria-hidden="true" /></div>
        <div>
          <h2 id="privacy-title">A recovery plan that respects your privacy</h2>
          <p>We plan to limit public report details, keep ownership evidence private, and let people coordinate a handover without publishing their contact information.</p>
          <Link className="text-link" href="/privacy">Read our privacy principles</Link>
        </div>
      </section>
    </>
  );
}
