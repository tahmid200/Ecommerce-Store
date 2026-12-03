import type { Metadata } from "next";
import { ProductListing } from "@/components/product-listing";
import { getDepartmentProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Women | Gabdhury",
  description: "Women's ready-to-wear, leather goods and accessories from Gabdhury.",
};

export default async function WomenPage() {
  const products = await getDepartmentProducts("women");

  return (
    <ProductListing
      eyebrow="Shop"
      title="Women"
      description="Ready-to-wear, leather goods and accessories, newest first."
      products={products}
    />
  );
}
