"use client";

import { useRouter } from "next/navigation";
import { CURRENCIES } from "@/lib/currency-shared";
import type { CurrencyCode } from "@/lib/types";

export function CurrencySwitcher({ currency }: { currency: CurrencyCode }) {
  const router = useRouter();

  return (
    <label className="currency-switch">
      <span className="sr-only">Currency</span>
      <select
        value={currency}
        onChange={async (e) => {
          const next = e.target.value as CurrencyCode;
          await fetch("/api/currency", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currency: next }),
          });
          router.refresh();
        }}
        aria-label="Display currency"
      >
        {CURRENCIES.map((code) => (
          <option key={code} value={code}>
            {code}
          </option>
        ))}
      </select>
    </label>
  );
}
