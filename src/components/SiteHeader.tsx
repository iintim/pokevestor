import Link from "next/link";
import { CurrencySwitcher } from "./CurrencySwitcher";
import type { CurrencyCode } from "@/lib/types";

const NAV = [
  { href: "/", label: "Top picks" },
  { href: "/search", label: "Search" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
] as const;

export function SiteHeader({
  currency,
  active,
}: {
  currency: CurrencyCode;
  active?: string;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-md">
      <div className="shell flex items-center justify-between gap-4 py-3.5">
        <Link href="/" className="flex min-w-0 items-baseline gap-2.5">
          <span className="brand-font text-xl font-extrabold tracking-tight">PokeVestor</span>
          <span className="eyebrow hidden sm:inline">TCG SIGNALS</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-2" aria-label="Primary">
          {NAV.map((item) => {
            const isActive =
              active === item.href ||
              (item.href !== "/" && active?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-2.5 py-1.5 transition-colors ${
                  isActive
                    ? "bg-[rgba(148,163,184,0.14)] text-white"
                    : "text-[var(--text-muted)] hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <CurrencySwitcher currency={currency} />
        </nav>
      </div>
    </header>
  );
}
