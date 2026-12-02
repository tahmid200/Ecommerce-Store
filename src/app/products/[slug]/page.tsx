import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductCard } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import { formatPrice } from "@/data/content";
import {
  getInventory,
  getProductBySlug,
  getProductSlugs,
  getRelatedProducts,
  getStockState,
  type StockState,
} from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return {
    title: `${product.name} | Gabdhury`,
    description: product.description,
  };
}

const stockCopy: Record<StockState, { label: string; dot: string }> = {
  "in-stock": { label: "In stock", dot: "bg-accent" },
  "low-stock": { label: "Low stock", dot: "bg-sale" },
  "sold-out": { label: "Sold out", dot: "bg-ink-faint" },
};

// Reads live inventory (uncached), so it renders inside <Suspense>.
async function PurchaseBlock({ productId }: { productId: number }) {
  const stock = await getInventory(productId);
  // A product without an inventory row is treated as sold out.
  const quantity = stock?.quantity ?? 0;
  const state = getStockState(quantity, stock?.lowStockThreshold ?? 5);
  const soldOut = state === "sold-out";

  return (
    <>
      <p className="type-ui mt-6 flex items-center gap-2" role="status">
        <span
          className={`inline-block h-2 w-2 rounded-full ${stockCopy[state].dot}`}
          aria-hidden="true"
        />
        {stockCopy[state].label}
        {state === "low-stock" && (
          <span className="text-ink-soft normal-case tracking-normal">
            — only {quantity} left
          </span>
        )}
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <button type="button" className="btn btn-primary btn-block" disabled={soldOut}>
          {soldOut ? "Sold out" : "Add to bag"}
        </button>
        <button type="button" className="btn btn-block">
          {soldOut ? "Notify me when available" : "Add to wishlist"}
        </button>
      </div>
    </>
  );
}

function PurchaseBlockFallback() {
  return (
    <div aria-hidden="true">
      <p className="type-ui mt-6 h-4 w-24 bg-surface-strong" />
      <div className="mt-8 flex flex-col gap-3">
        <div className="h-12 bg-surface-strong" />
        <div className="h-12 border border-line" />
      </div>
    </div>
  );
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product.id, product.categoryId);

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
            <li>
              <Link href="/#new-arrivals" className="link-quiet">
                {product.category}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">
              {product.name}
            </li>
          </ol>
        </nav>
      </div>

      <section className="container-page pb-[var(--spacing-section)]">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
          {/* Large imagery */}
          <div className="media-portrait lg:sticky lg:top-[calc(var(--spacing-header)+1.5rem)] lg:self-start">
            <Image
              src={product.image}
              alt={product.alt}
              fill
              priority
              sizes="(min-width: 1024px) 56vw, 100vw"
            />
            {product.badge && (
              <span className="type-ui absolute left-4 top-4 bg-canvas px-3 py-1.5 text-[0.625rem]">
                {product.badge}
              </span>
            )}
          </div>

          {/* Product information */}
          <div className="lg:py-6">
            <p className="type-eyebrow">{product.category}</p>
            <h1 className="type-title mt-3 !text-[length:clamp(1.75rem,1.3rem+1.8vw,3rem)]">
              {product.name}
            </h1>
            <p className="mt-4 text-lead !text-ink">{formatPrice(product.price)}</p>

            <p className="mt-8 max-w-prose text-ink-soft">{product.description}</p>

            <Suspense fallback={<PurchaseBlockFallback />}>
              <PurchaseBlock productId={product.id} />
            </Suspense>

            <ul className="mt-10 hairline-t text-label">
              <li className="hairline-b py-4">
                <span className="type-ui">Complimentary shipping</span>
                <span className="mt-1 block text-ink-soft">On all orders over $250.</span>
              </li>
              <li className="hairline-b py-4">
                <span className="type-ui">Free returns</span>
                <span className="mt-1 block text-ink-soft">Within 30 days of delivery.</span>
              </li>
            </ul>

            <details className="group hairline-b" open>
              <summary className="type-ui flex cursor-pointer list-none items-center justify-between py-5 [&::-webkit-details-marker]:hidden">
                Details
                <span className="transition-transform group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <ul className="space-y-2 pb-6 text-body text-ink-soft">
                {product.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>

            <p className="type-eyebrow mt-6">Product code: {product.sku}</p>
          </div>
        </div>
      </section>

      {/* Related products */}
      <section className="section hairline-t">
        <div className="container-page">
          <SectionHeading eyebrow="Complete the look" title="You may also like" />
        </div>
        <div className="container-page mt-8 md:mt-12">
          <div className="product-grid hairline">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
