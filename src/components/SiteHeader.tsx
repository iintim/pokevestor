import Link from "next/link";
import { Suspense } from "react";
import { AccountHeaderLinks } from "./AccountHeaderLinks";
import { BrandLogo } from "./BrandLogo";
import { CurrencySwitcher } from "./CurrencySwitcher";
import { HeaderSearch } from "./HeaderSearch";
import { SearchForm } from "./SearchForm";
import { SiteNav } from "./SiteNav";
import type { CurrencyCode } from "@/lib/types";

export function SiteHeader({
  currency,
}: {
  currency: CurrencyCode;
}) {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_82%,transparent)] backdrop-blur-md">
      <div className="shell site-header__bar">
        <Link href="/" className="site-header__brand">
          <BrandLogo size="sm" />
          <span className="eyebrow hidden md:inline">Prices and picks</span>
        </Link>
        <nav className="site-header__nav" aria-label="Primary">
          <Suspense fallback={null}>
            <SiteNav />
          </Suspense>
        </nav>
        <div className="site-header__tools">
          <Suspense fallback={null}>
            <AccountHeaderLinks />
          </Suspense>
          <CurrencySwitcher currency={currency} />
        </div>
      </div>
      <div className="shell site-header__search">
        <Suspense
          fallback={<SearchForm q="" lang="all" era="all" maxPrice={null} currency={currency} compact />}
        >
          <HeaderSearch currency={currency} />
        </Suspense>
      </div>
    </header>
  );
}
