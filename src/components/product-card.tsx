import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/data/content";
import type { ProductSummary } from "@/lib/catalog";

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link href={`/products/${product.slug}`} className="product-card">
      <div className="media-portrait">
        <Image
          src={product.image}
          alt={product.alt}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
        />
        {product.badge && (
          <span className="type-ui absolute left-3 top-3 bg-canvas px-2 py-1 text-[0.625rem]">
            {product.badge}
          </span>
        )}
      </div>
      <div className="product-card__meta">
        <p className="type-eyebrow">{product.category}</p>
        <p className="mt-1 text-ink">{product.name}</p>
        <p className="product-card__price mt-1">{formatPrice(product.price)}</p>
      </div>
    </Link>
  );
}
