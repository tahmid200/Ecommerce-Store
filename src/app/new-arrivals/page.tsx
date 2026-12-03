import type { Metadata } from "next";
import { ProductListing } from "@/components/product-listing";
import { getNewArrivals } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "New arrivals | Gabdhury",
  description: "The latest ready-to-wear, leather goods and accessories from Gabdhury.",
};

export default async function NewArrivalsPage() {
  // Newest first (created_at desc). Cached via the catalog layer.
  const products = await getNewArrivals(48);

  return (
    <ProductListing
      eyebrow="Just in"
      title="New arrivals"
      description="The latest additions to the collection, newest first."
      products={products}
    />
  );
}
