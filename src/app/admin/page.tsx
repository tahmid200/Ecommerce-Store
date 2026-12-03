import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AdminStockRow } from "@/components/admin-stock-row";
import { formatPrice } from "@/data/content";
import { getAdminProducts } from "@/lib/admin-catalog";
import { getStockState } from "@/lib/catalog";

const stockLabel = {
  "in-stock": { text: "In stock", className: "text-accent" },
  "low-stock": { text: "Low stock", className: "text-ink-soft" },
  "sold-out": { text: "Sold out", className: "text-sale" },
} as const;

// Reads the session (via getAdminProducts) and live stock: streams behind <Suspense>.
async function InventoryList() {
  const items = await getAdminProducts();

  const states = items.map((p) => getStockState(p.quantity ?? 0, p.lowStockThreshold ?? 5));
  const low = states.filter((s) => s === "low-stock").length;
  const soldOut = states.filter((s) => s === "sold-out").length;

  return (
    <>
      <p className="mt-6 text-ink-soft">
        {items.length} products · {low} low stock · {soldOut} sold out
      </p>
      <ul className="hairline-t mt-8">
        {items.map((p, i) => {
          const state = stockLabel[states[i]];
          return (
            <li
              key={p.id}
              className="hairline-b grid gap-6 py-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-10"
            >
              <div className="flex gap-4">
                <Link
                  href={`/products/${p.slug}`}
                  className="media-portrait w-16 shrink-0"
                  aria-label={`View ${p.name} in the store`}
                >
                  <Image src={p.imageUrl} alt={p.imageAlt} fill sizes="64px" />
                </Link>
                <div className="min-w-0">
                  <p className="type-ui">{p.name}</p>
                  <p className="mt-1 text-label text-ink-soft">
                    {p.sku} · {p.category} · {formatPrice(p.priceCents / 100)}
                  </p>
                  <p className="mt-2 text-label">
                    <span className={state.className}>{state.text}</span>
                    <span className="text-ink-soft">
                      {" "}
                      · {p.quantity ?? 0} units · {p.isPublished ? "Published" : "Hidden"}
                    </span>
                  </p>
                </div>
              </div>
              <AdminStockRow
                key={`${p.id}-${p.quantity}`}
                productId={p.id}
                name={p.name}
                quantity={p.quantity}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function AdminPage() {
  return (
    <section className="container-page py-[var(--spacing-section)]">
      <p className="type-eyebrow">Admin</p>
      <h1 className="type-title mt-2">Inventory</h1>
      <Suspense fallback={<div className="mt-8 h-64 bg-surface" aria-hidden />}>
        <InventoryList />
      </Suspense>
    </section>
  );
}
