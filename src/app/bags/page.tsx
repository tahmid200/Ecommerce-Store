import type { Metadata } from "next";
import { ProductListing } from "@/components/product-listing";
import { getCategoryProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Bags | Gabdhury",
  description: "Leather bags and top-handle, shoulder and everyday styles from Gabdhury.",
};

export default async function BagsPage() {
  const products = await getCategoryProducts("bags");

  return (
    <ProductListing
      eyebrow="Leather goods"
      title="Bags"
      description="Top-handle, shoulder and everyday bags, newest first."
      products={products}
    />
  );
}
