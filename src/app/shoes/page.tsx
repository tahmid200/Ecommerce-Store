import type { Metadata } from "next";
import { ProductListing } from "@/components/product-listing";
import { getCategoryProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Shoes | Gabdhury",
  description: "Derbies, runners and footwear from Gabdhury.",
};

export default async function ShoesPage() {
  const products = await getCategoryProducts("shoes");

  return (
    <ProductListing
      eyebrow="Footwear"
      title="Shoes"
      description="Derbies, runners and everyday footwear, newest first."
      products={products}
    />
  );
}
