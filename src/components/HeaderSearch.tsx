"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { SearchForm } from "./SearchForm";
import { parseEra, parseLang, parseMaxPrice } from "@/lib/filters";
import type { CurrencyCode } from "@/lib/types";

export function HeaderSearch({ currency }: { currency: CurrencyCode }) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const onSearch = pathname === "/search";
  const q = onSearch ? (searchParams.get("q") ?? "") : "";
  const lang = parseLang(onSearch ? (searchParams.get("lang") ?? undefined) : undefined);
  const era = parseEra(onSearch ? (searchParams.get("era") ?? undefined) : undefined);
  const maxPrice = parseMaxPrice(onSearch ? (searchParams.get("maxPrice") ?? undefined) : undefined);

  return (
    <SearchForm q={q} lang={lang} era={era} maxPrice={maxPrice} currency={currency} compact />
  );
}
