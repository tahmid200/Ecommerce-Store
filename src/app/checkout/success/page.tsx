import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { formatPrice } from "@/data/content";
import { fulfillCheckoutSession } from "@/lib/fulfill";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Order confirmed | Gabdhury" };

// Reads searchParams and the session: must stream behind <Suspense>.
async function Confirmation({ searchParams }: { searchParams: PageProps<"/checkout/success">["searchParams"] }) {
  const { session_id } = await searchParams;
  const user = await requireUser("/cart");
  const sessionId = typeof session_id === "string" ? session_id : null;

  // Never trust the query string: fulfillment re-fetches the session from Stripe,
  // requires it to be paid and owned by this user. It is idempotent, so it is safe
  // alongside the webhook, and it clears the cart without waiting for the webhook.
  if (sessionId) {
    try {
      await fulfillCheckoutSession(sessionId, user.id);
    } catch (err) {
      console.error("Success-page fulfillment failed", err);
    }
  }
  const [order] = sessionId
    ? await db
        .select({ id: orders.id, totalCents: orders.totalCents, email: orders.email })
        .from(orders)
        .where(and(eq(orders.stripeSessionId, sessionId), eq(orders.userId, user.id)))
        .limit(1)
    : [];

  if (!sessionId) {
    return (
      <div className="mt-10">
        <p className="text-ink-soft">We couldn&apos;t find an order for this link.</p>
        <Link href="/cart" className="btn btn-primary mt-8">
          Back to your bag
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-10">
      {order ? (
        <>
          <p className="text-ink-soft">
            Thank you. Order #{order.id} for {formatPrice(order.totalCents / 100)} is confirmed
            {order.email ? `, and a receipt is on its way to ${order.email}` : ""}.
          </p>
        </>
      ) : (
        <p className="text-ink-soft" role="status">
          Your payment was received and your order is being finalized. Refresh in a moment to see
          it.
        </p>
      )}
      <Link href="/new-arrivals" className="btn btn-primary mt-8">
        Continue shopping
      </Link>
    </div>
  );
}

export default function CheckoutSuccessPage(props: PageProps<"/checkout/success">) {
  return (
    <section className="container-page py-[var(--spacing-section)]">
      <p className="type-eyebrow">Checkout</p>
      <h1 className="type-title mt-3">Order confirmed</h1>
      <Suspense fallback={<div className="mt-10 h-40 bg-surface" aria-hidden="true" />}>
        <Confirmation searchParams={props.searchParams} />
      </Suspense>
    </section>
  );
}
