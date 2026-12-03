import type { Metadata } from "next";
import { ProductListing } from "@/components/product-listing";
import { getDepartmentProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Men | Gabdhury",
  description: "Men's ready-to-wear, leather goods and accessories from Gabdhury.",
};

export default async function MenPage() {
  const products = await getDepartmentProducts("men");

  return (
    <ProductListing
      eyebrow="Shop"
      title="Men"
      description="Ready-to-wear, leather goods and accessories, newest first."
      products={products}
    />
  );
}
