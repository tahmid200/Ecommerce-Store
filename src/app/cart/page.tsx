import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CartLineControls } from "@/components/cart-line-controls";
import { CheckoutButton } from "@/components/checkout-button";
import { formatPrice } from "@/data/content";
import { getCart } from "@/lib/cart";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your bag | Gabdhury" };

// Reads the session and live cart: streams in behind <Suspense>.
async function CartContents() {
  const user = await requireUser("/cart");
  const lines = await getCart(user.id);

  if (lines.length === 0) {
    return (
      <div className="mt-10">
        <p className="text-ink-soft">Your bag is empty.</p>
        <Link href="/new-arrivals" className="btn btn-primary mt-8">
          Shop new arrivals
        </Link>
      </div>
    );
  }

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
      <ul className="hairline-t">
        {lines.map((line) => (
          <li key={line.productId} className="hairline-b flex gap-4 py-6 sm:gap-6">
            <Link
              href={`/products/${line.slug}`}
              className="media-portrait w-24 shrink-0 sm:w-32"
            >
              <Image src={line.image} alt={line.alt} fill sizes="128px" />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="flex justify-between gap-4">
                <Link href={`/products/${line.slug}`} className="type-ui">
                  {line.name}
                </Link>
                <span className="type-ui shrink-0">
                  {formatPrice(line.price * line.quantity)}
                </span>
              </div>
              {line.stock <= 0 ? (
                <p className="text-label text-sale">Sold out — remove to continue.</p>
              ) : null}
              <CartLineControls
                productId={line.productId}
                quantity={line.quantity}
                stock={line.stock}
              />
            </div>
          </li>
        ))}
      </ul>

      <aside className="lg:sticky lg:top-[calc(var(--spacing-header)+1.5rem)] lg:self-start">
        <div className="flex justify-between py-4 hairline-b">
          <span className="type-ui">Subtotal</span>
          <span className="type-ui">{formatPrice(subtotal)}</span>
        </div>
        <p className="mt-4 text-label text-ink-soft">
          Shipping and taxes are calculated at checkout.
        </p>
        <CheckoutButton disabled={lines.some((l) => l.stock <= 0 || l.quantity > l.stock)} />
      </aside>
    </div>
  );
}

export default function CartPage() {
  return (
    <section className="container-page py-[var(--spacing-section)]">
      <p className="type-eyebrow">Bag</p>
      <h1 className="type-title mt-3">Your bag</h1>
      <Suspense fallback={<div className="mt-10 h-64 bg-surface" aria-hidden="true" />}>
        <CartContents />
      </Suspense>
    </section>
  );
}
