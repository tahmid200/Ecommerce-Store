"use client";

import { useState, useTransition } from "react";
import { restockProduct, setStock, type StockResult } from "@/app/actions/admin-inventory";

// Render with key={`${productId}-${quantity}`} so local inputs reset to the
// fresh server value after refresh().
export function AdminStockRow({
  productId,
  name,
  quantity,
}: {
  productId: number;
  name: string;
  quantity: number | null;
}) {
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(String(quantity ?? 0));
  const [amount, setAmount] = useState("25");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const parsed = Number(value);
  const dirty = value.trim() !== "" && parsed !== (quantity ?? 0);

  function run(action: () => Promise<StockResult>, okText: (q: number) => string) {
    setMessage(null);
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.ok
          ? { kind: "ok", text: okText(result.quantity) }
          : { kind: "error", text: result.error },
      );
    });
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`qty-${productId}`} className="type-eyebrow">
          Quantity
        </label>
        <div className="mt-1 flex items-end gap-3">
          <input
            id={`qty-${productId}`}
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            className="field w-24"
            value={value}
            disabled={pending}
            aria-label={`Quantity for ${name}`}
            onChange={(e) => setValue(e.target.value)}
          />
          <button
            type="button"
            className="btn"
            disabled={pending || !dirty}
            onClick={() =>
              run(
                () => setStock(productId, parsed, quantity),
                (q) => `Saved: ${q} in stock.`,
              )
            }
          >
            Save
          </button>
        </div>
      </div>

      <div>
        <label htmlFor={`add-${productId}`} className="type-eyebrow">
          Order more
        </label>
        <div className="mt-1 flex items-end gap-3">
          <input
            id={`add-${productId}`}
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            className="field w-24"
            value={amount}
            disabled={pending}
            aria-label={`Units to order for ${name}`}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending || amount.trim() === ""}
            onClick={() =>
              run(
                () => restockProduct(productId, Number(amount)),
                (q) => `Added ${Number(amount)}. Now ${q} in stock.`,
              )
            }
          >
            {pending ? "Please wait…" : "Order more"}
          </button>
        </div>
      </div>

      <p
        role={message?.kind === "error" ? "alert" : "status"}
        className={`min-h-5 text-label sm:col-span-2 ${
          message?.kind === "error" ? "text-sale" : "text-ink-soft"
        }`}
      >
        {message?.text}
      </p>
    </div>
  );
}
