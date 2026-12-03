"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { addToCart } from "@/app/actions/cart";

export function AddToCartButton({
  productId,
  soldOut,
}: {
  productId: number;
  soldOut: boolean;
}) {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "added" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  function onClick() {
    setMessage(null);
    startTransition(async () => {
      // Signed-out users are redirected to /sign-in by the action.
      const result = await addToCart(productId, pathname);
      if (result.ok) {
        setStatus("added");
      } else {
        setStatus("error");
        setMessage(result.error);
      }
    });
  }

  return (
    <>
      <button
        type="button"
        className="btn btn-primary btn-block"
        disabled={soldOut || pending}
        onClick={onClick}
      >
        {soldOut ? "Sold out" : pending ? "Adding…" : status === "added" ? "Added — add another" : "Add to bag"}
      </button>
      <p role="status" className="min-h-5 text-label text-ink-soft">
        {status === "added" && (
          <>
            Added to your bag.{" "}
            <Link href="/cart" className="link text-ink">
              View bag
            </Link>
          </>
        )}
        {status === "error" && <span className="text-sale">{message}</span>}
      </p>
    </>
  );
}
