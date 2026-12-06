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
    <header className="site-header sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-md">
      <div className="shell site-header__bar">
        <Link href="/" className="site-header__brand">
          <span className="brand-font text-xl font-extrabold tracking-tight">PokeYield</span>
          <span className="eyebrow hidden md:inline">TCG SIGNALS</span>
        </Link>
        <nav className="site-header__nav" aria-label="Primary">
          {NAV.map((item) => {
            const isActive =
              active === item.href ||
              (item.href !== "/" && active?.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`site-header__link${isActive ? " is-active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="site-header__currency">
          <CurrencySwitcher currency={currency} />
        </div>
      </div>
    </header>
  );
}
