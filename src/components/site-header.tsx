import Link from "next/link";
import { navLinks } from "@/data/content";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 hairline-b bg-canvas">
      <div className="container-page grid h-[var(--spacing-header)] grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center">
          <MobileNav links={navLinks} />
          <nav aria-label="Primary" className="hidden gap-8 lg:flex">
            {navLinks.map((link) => (
              <Link key={link.label} href={link.href} className="link-quiet">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <Link
          href="/"
          className="font-display text-xl uppercase tracking-[0.3em] sm:text-2xl"
          aria-label="Gabdhury, home"
        >
          Gabdhury
        </Link>
        <div className="flex items-center justify-end gap-5 sm:gap-8">
          <Link href="#" className="link-quiet hidden sm:inline">
            Search
          </Link>
          <Link href="#" className="link-quiet hidden sm:inline">
            Account
          </Link>
          <Link href="#" className="link-quiet">
            Bag (0)
          </Link>
        </div>
      </div>
    </header>
  );
}
