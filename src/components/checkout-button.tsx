"use client";

import { useState, useTransition } from "react";
import { startCheckout } from "@/app/actions/checkout";

export function CheckoutButton({ disabled }: { disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    setError(null);
    startTransition(async () => {
      // Redirects to Stripe on success; only returns when something went wrong.
      const result = await startCheckout();
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <div>
      <button
        type="button"
        className="btn btn-primary btn-block mt-8"
        disabled={disabled || pending}
        onClick={onClick}
      >
        {pending ? "Redirecting to checkout…" : "Checkout"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-label text-sale">
          {error}
        </p>
      )}
    </div>
  );
}
