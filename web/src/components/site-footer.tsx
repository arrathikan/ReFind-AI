import Link from "next/link";
import { Brand } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-grid">
          <div>
            <Brand />
            <p>A lost-and-found platform in development, designed to help people recover what matters.</p>
          </div>
          <nav aria-label="Footer navigation">
            <h2>Explore</h2>
            <Link href="/about">About</Link>
            <Link href="/how-it-works">How It Works</Link>
            <Link href="/search">Search</Link>
          </nav>
          <div>
            <h2>Support</h2>
            <Link href="/privacy">Privacy</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div>
            <h2>Get the app</h2>
            <Link href="/download">Android and iOS</Link>
            <p>Coming soon</p>
          </div>
        </div>
        <p className="copyright">© {new Date().getUTCFullYear()} ReFind AI.</p>
      </div>
    </footer>
  );
}
