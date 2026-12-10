import "@fontsource-variable/manrope";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { readWebSession } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ReFind AI | Lost something? Let’s find it.", template: "%s | ReFind AI" },
  description: "ReFind AI is building a privacy-minded lost-and-found service that uses intelligent matching to connect owners and finders.",
  applicationName: "ReFind AI",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const signedIn = Boolean(await readWebSession());
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <SiteHeader signedIn={signedIn} />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
