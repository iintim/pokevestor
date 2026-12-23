"use client";

import { useEffect, useState } from "react";
import { addPortfolioFormAction, addWishlistFormAction } from "@/app/actions/collections";
import { formatMoney, langBadge } from "@/lib/format";
import type { CurrencyCode } from "@/lib/types";

type Hit = {
  id: string;
  name: string;
  englishName: string;
  setName: string;
  number: string;
  language: string;
  priced: boolean;
  displayPrice: number | null;
};

export function CollectionSearch({
  currency,
  mode,
}: {
  currency: CurrencyCode;
  mode: "portfolio" | "wishlist";
}) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [picked, setPicked] = useState<Hit | null>(null);

  const query = q.trim();

  useEffect(() => {
    if (query.length < 2) return;
    const handle = window.setTimeout(async () => {
      const res = await fetch(`/api/search?${new URLSearchParams({ q: query, currency })}`);
      const data = (await res.json()) as { results?: Hit[] };
      setHits(data.results ?? []);
    }, 160);
    return () => window.clearTimeout(handle);
  }, [query, currency]);

  const visibleHits = query.length < 2 ? [] : hits;

  return (
    <div className="collection-search">
      <label>
        Find a card
        <input
          type="search"
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setPicked(null);
          }}
          placeholder="Search name, set, number"
        />
      </label>
      {visibleHits.length > 0 && !picked ? (
        <ul className="collection-search__hits">
          {visibleHits.map((hit) => (
            <li key={hit.id}>
              <button type="button" onClick={() => setPicked(hit)}>
                <span>
                  {hit.name}
                  {hit.englishName && hit.englishName !== hit.name ? ` · ${hit.englishName}` : ""}
                </span>
                <span className="muted">
                  {langBadge(hit.language)} · {hit.setName} · {hit.number}
                </span>
                <span className="price">
                  {hit.priced && hit.displayPrice != null ? formatMoney(hit.displayPrice, currency) : "Unpriced"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {picked ? (
        mode === "portfolio" ? (
          <form action={addPortfolioFormAction} className="account-form account-form--inline">
            <input type="hidden" name="cardId" value={picked.id} />
            <p>
              Adding <strong>{picked.name}</strong>
            </p>
            <label>
              Quantity
              <input name="quantity" type="number" min={1} max={9999} defaultValue={1} required />
            </label>
            <label>
              Paid each ({currency})
              <input name="paid" type="number" min={0} step="0.01" placeholder="Optional" />
            </label>
            <button className="btn btn-gold" type="submit">
              Add to portfolio
            </button>
          </form>
        ) : (
          <form action={addWishlistFormAction} className="account-form account-form--inline">
            <input type="hidden" name="cardId" value={picked.id} />
            <p>
              Watching <strong>{picked.name}</strong>
              {picked.priced && picked.displayPrice != null
                ? ` at ${formatMoney(picked.displayPrice, currency)}`
                : ""}
            </p>
            <button className="btn btn-gold" type="submit">
              Add to wishlist
            </button>
          </form>
        )
      ) : null}
    </div>
  );
}
