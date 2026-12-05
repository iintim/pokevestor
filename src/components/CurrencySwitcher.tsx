"use client";

import { useRouter } from "next/navigation";
import { CURRENCIES, CURRENCY_COOKIE, type CurrencyCode } from "@/lib/types";

export function CurrencySwitcher({ currency }: { currency: CurrencyCode }) {
  const router = useRouter();

  return (
    <label className="ml-1 sm:ml-2 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
      <span className="hidden md:inline">Currency</span>
      <select
        className="rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-[var(--text)]"
        value={currency}
        aria-label="Display currency"
        onChange={(e) => {
          const next = e.target.value as CurrencyCode;
          document.cookie = `${CURRENCY_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
          router.refresh();
        }}
      >
        {CURRENCIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
    </label>
  );
}
