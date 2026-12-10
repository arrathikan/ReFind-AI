"use client";

import { Download, Menu } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";

export const navigation = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/search", label: "Search" },
  { href: "/download", label: "Download App" },
] as const;

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="ReFind AI home">
      <Image src="/icon.svg" alt="" width={38} height={38} unoptimized />
      <span>ReFind <b>AI</b></span>
    </Link>
  );
}

function NavigationLinks({ pathname, onNavigate, signedIn }: { pathname: string; onNavigate?: () => void; signedIn: boolean }) {
  return [...navigation, { href: "/profile", label: signedIn ? "Profile" : "Sign in" }].map(({ href, label }) => (
    <li key={href}>
      <Link href={href} onClick={onNavigate} aria-current={pathname === href ? "page" : undefined}
        className={href === "/download" ? "navigation-download" : undefined}>
        {href === "/download" && <Download size={16} aria-hidden="true" />}
        {label}
      </Link>
    </li>
  ));
}

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const pathname = usePathname();
  const menu = useRef<HTMLUListElement>(null);

  function closeMenu() {
    menu.current?.hidePopover?.();
  }

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Brand />
        <nav aria-label="Main navigation" className="main-nav">
          <ul className="desktop-links"><NavigationLinks pathname={pathname} signedIn={signedIn} /></ul>
          <button type="button" className="menu-toggle" popoverTarget="site-menu" aria-controls="site-menu">
            <Menu size={21} aria-hidden="true" />
            Menu
          </button>
          <ul className="mobile-links" id="site-menu" popover="auto" ref={menu}>
            <NavigationLinks pathname={pathname} onNavigate={closeMenu} signedIn={signedIn} />
          </ul>
        </nav>
      </div>
    </header>
  );
}
