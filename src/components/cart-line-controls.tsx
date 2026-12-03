"use client";

import { useState, useTransition } from "react";
import { removeFromCart, updateCartQuantity } from "@/app/actions/cart";

export function CartLineControls({
  productId,
  quantity,
  stock,
}: {
  productId: number;
  quantity: number;
  stock: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => ReturnType<typeof removeFromCart>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <div>
      <div className="flex items-center gap-6">
        <div className="hairline inline-flex items-center">
          <button
            type="button"
            className="type-ui h-10 w-10 disabled:opacity-40"
            aria-label="Decrease quantity"
            disabled={pending}
            onClick={() => run(() => updateCartQuantity(productId, quantity - 1))}
          >
            −
          </button>
          <span className="type-ui w-8 text-center" aria-live="polite">
            {quantity}
          </span>
          <button
            type="button"
            className="type-ui h-10 w-10 disabled:opacity-40"
            aria-label="Increase quantity"
            disabled={pending || quantity >= stock}
            onClick={() => run(() => updateCartQuantity(productId, quantity + 1))}
          >
            +
          </button>
        </div>
        <button
          type="button"
          className="link-quiet"
          disabled={pending}
          onClick={() => run(() => removeFromCart(productId))}
        >
          Remove
        </button>
      </div>
      {quantity >= stock && stock > 0 && (
        <p className="mt-2 text-label text-ink-soft">Maximum available quantity.</p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-label text-sale">
          {error}
        </p>
      )}
    </div>
  );
}
