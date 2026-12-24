import Link from "next/link";
import { Suspense } from "react";
import { AccountHeaderLinks } from "./AccountHeaderLinks";
import { BrandLogo } from "./BrandLogo";
import { CurrencySwitcher } from "./CurrencySwitcher";
import type { CurrencyCode } from "@/lib/types";

const NAV = [
  { href: "/", label: "Picks" },
  { href: "/search", label: "Search" },
  { href: "/methodology", label: "How it works" },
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
          <BrandLogo size="sm" />
          <span className="eyebrow hidden md:inline">Prices and picks</span>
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
          <Suspense fallback={null}>
            <AccountHeaderLinks />
          </Suspense>
        </nav>
        <div className="site-header__currency">
          <CurrencySwitcher currency={currency} />
        </div>
      </div>
    </header>
  );
}
