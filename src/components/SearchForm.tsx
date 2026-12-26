"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { buildQuery } from "@/lib/filters";
import { cardHref, formatMoney, formatVariant, langBadge } from "@/lib/format";
import type { CurrencyCode, EraFilter, LangFilter } from "@/lib/types";

type Suggestion = {
  id: string;
  name: string;
  englishName: string;
  setName: string;
  number: string;
  variant?: string;
  language: string;
  badge: string;
  priced: boolean;
  usd: number | null;
  displayPrice: number | null;
  image: string | null;
};

export function SearchForm({
  q,
  lang,
  era,
  maxPrice,
  currency = "USD",
  compact = false,
}: {
  q: string;
  lang: LangFilter;
  era: EraFilter;
  maxPrice: number | null;
  currency?: CurrencyCode;
  compact?: boolean;
}) {
  const router = useRouter();
  const listId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(q);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const [hits, setHits] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setValue(q);
  }, [q]);

  useEffect(() => {
    const query = value.trim();
    if (!focused || query.length < 2) {
      setHits([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const handle = window.setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({ q: query, currency });
      if (lang !== "all") params.set("lang", lang);
      if (era !== "all") params.set("era", era);
      if (maxPrice != null) params.set("maxPrice", String(maxPrice));
      try {
        const res = await fetch(`/api/search?${params.toString()}`);
        const data = (await res.json()) as { results?: Suggestion[] };
        setHits(data.results ?? []);
        setOpen(true);
        setActive(-1);
      } catch {
        setHits([]);
      } finally {
        setLoading(false);
      }
    }, 160);

    return () => window.clearTimeout(handle);
  }, [value, lang, era, maxPrice, currency, focused]);

  useEffect(() => {
    function onDocClick(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function goSearch(next = value) {
    const href = `/search${buildQuery({
      q: next.trim() || null,
      lang: lang === "all" ? null : lang,
      era: era === "all" ? null : era,
      maxPrice: maxPrice != null ? String(maxPrice) : null,
    })}`;
    setOpen(false);
    router.push(href);
  }

  return (
    <div className={`search-wrap${compact ? " search-wrap--compact" : ""}`} ref={wrapRef}>
      <form
        className={`search-form${compact ? " search-form--compact" : ""}`}
        action="/search"
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          if (active >= 0 && hits[active]) {
            router.push(cardHref(hits[active]!.id));
            return;
          }
          goSearch();
        }}
      >
        {lang !== "all" ? <input type="hidden" name="lang" value={lang} /> : null}
        {era !== "all" ? <input type="hidden" name="era" value={era} /> : null}
        {maxPrice != null ? <input type="hidden" name="maxPrice" value={maxPrice} /> : null}
        <input
          type="search"
          name="q"
          value={value}
          autoComplete="off"
          placeholder="Search name, set, number"
          aria-label="Search cards"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          onChange={(event) => setValue(event.target.value)}
          onFocus={() => {
            setFocused(true);
            if (hits.length) setOpen(true);
          }}
          onBlur={() => {
            window.setTimeout(() => setFocused(false), 120);
          }}
          onKeyDown={(event) => {
            if (!open || hits.length === 0) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((i) => (i + 1) % hits.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => (i <= 0 ? hits.length - 1 : i - 1));
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
        />
        <button type="submit">Search</button>
        {q ? (
          <a
            className="btn btn-ghost"
            href={`/search${buildQuery({
              lang: lang === "all" ? null : lang,
              era: era === "all" ? null : era,
              maxPrice: maxPrice != null ? String(maxPrice) : null,
            })}`}
          >
            Clear
          </a>
        ) : null}
      </form>

      {open && value.trim().length >= 2 ? (
        <ul className="search-suggest" id={listId} role="listbox">
          {loading && hits.length === 0 ? (
            <li className="search-suggest__empty">Looking up cards...</li>
          ) : hits.length === 0 ? (
            <li className="search-suggest__empty">No matching cards yet. Try another spelling.</li>
          ) : (
            hits.map((hit, index) => (
              <li key={hit.id} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  className={`search-suggest__item${index === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => router.push(cardHref(hit.id))}
                >
                  {hit.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={hit.image} alt="" width={36} height={50} />
                  ) : (
                    <span className="search-suggest__ph" />
                  )}
                  <span className="search-suggest__meta">
                    <span className="search-suggest__name">
                      {hit.name}
                      {hit.englishName && hit.englishName !== hit.name ? ` · ${hit.englishName}` : ""}
                    </span>
                    <span className="muted">
                      {langBadge(hit.language)} · {hit.setName} · {hit.number}
                      {formatVariant(hit.variant) ? ` · ${formatVariant(hit.variant)}` : ""}
                    </span>
                  </span>
                  <span className="search-suggest__price">
                    {hit.priced && hit.displayPrice != null
                      ? formatMoney(hit.displayPrice, currency)
                      : "Unpriced"}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
