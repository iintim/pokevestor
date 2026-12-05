import Link from "next/link";
import { CurrencySwitcher } from "./CurrencySwitcher";
import type { CurrencyCode } from "@/lib/types";

export function SiteHeader({ currency }: { currency: CurrencyCode }) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden />
          <span className="brand__name">PokeVestor</span>
        </Link>
        <nav className="site-nav" aria-label="Primary">
          <Link href="/">Picks</Link>
          <Link href="/search">Search</Link>
          <Link href="/methodology">Methodology</Link>
          <Link href="/about">About</Link>
        </nav>
        <CurrencySwitcher currency={currency} />
      </div>
    </header>
  );
}
