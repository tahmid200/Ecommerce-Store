import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import type { ProductSummary } from "@/lib/catalog";

// Shared layout for product listing pages (New arrivals, Women, Men).
export function ProductListing({
  eyebrow,
  title,
  description,
  products,
}: {
  eyebrow: string;
  title: string;
  description: string;
  products: ProductSummary[];
}) {
  return (
    <>
      <div className="container-page pb-6 pt-6 md:pt-8">
        <nav aria-label="Breadcrumb" className="type-eyebrow">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="link-quiet">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">
              {title}
            </li>
          </ol>
        </nav>
      </div>

      <section className="container-page pb-8 pt-4 md:pb-12 md:pt-8">
        <p className="type-eyebrow mb-2">{eyebrow}</p>
        <h1 className="type-title !text-[length:clamp(1.75rem,1.3rem+1.8vw,3rem)]">
          {title}
        </h1>
        <p className="mt-4 max-w-prose text-ink-soft">{description}</p>
      </section>

      <section className="container-page pb-[var(--spacing-section)]">
        {products.length > 0 ? (
          <>
            <p className="type-eyebrow mb-4">
              {products.length} {products.length === 1 ? "product" : "products"}
            </p>
            <div className="product-grid">
              {products.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          </>
        ) : (
          <p className="hairline-t py-12 text-ink-soft">
            Nothing here right now. Please check back soon.
          </p>
        )}
      </section>
    </>
  );
}
