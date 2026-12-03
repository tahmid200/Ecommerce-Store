import Link from "next/link";
import { Suspense } from "react";
import { navLinks } from "@/data/content";
import { getCartCount } from "@/lib/cart";
import { getSession } from "@/lib/session";
import { MobileNav } from "./mobile-nav";
import { SignOutButton } from "./sign-out-button";

// Both read the session cookie, so they stream in behind <Suspense> and the
// rest of the header stays in the static shell.
async function AccountLinks() {
  const session = await getSession();
  if (!session) {
    return (
      <Link href="/sign-in" className="link-quiet">
        Sign in
      </Link>
    );
  }
  return (
    <>
      <span className="type-eyebrow hidden max-w-[10rem] truncate md:inline">
        {session.user.name}
      </span>
      <SignOutButton />
    </>
  );
}

async function BagLink() {
  const session = await getSession();
  const count = session ? await getCartCount(session.user.id) : 0;
  return (
    <Link href="/cart" className="link-quiet">
      Bag ({count})
    </Link>
  );
}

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
          <Suspense
            fallback={
              <span className="link-quiet hidden sm:inline" aria-hidden="true">
                Account
              </span>
            }
          >
            <AccountLinks />
          </Suspense>
          <Suspense
            fallback={
              <span className="link-quiet" aria-hidden="true">
                Bag
              </span>
            }
          >
            <BagLink />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
