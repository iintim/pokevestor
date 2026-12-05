"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { encodeCardId, languageBadge, shortDash } from "@/lib/format";

type Hit = {
  id: string;
  name: string;
  name_en: string;
  set_name: string;
  number: string;
  language: string;
  priced: boolean;
};

export function SearchBox({
  initialQuery = "",
  large = false,
}: {
  initialQuery?: string;
  large?: boolean;
}) {
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(initialQuery);
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (q.trim().length < 2) {
      setHits([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { results: Hit[] };
        setHits(data.results ?? []);
        setOpen(true);
      } catch {
        /* ignore abort */
      }
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  return (
    <div className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          startTransition(() => {
            router.push(`/search?q=${encodeURIComponent(q.trim())}`);
          });
        }}
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => hits.length > 0 && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder={shortDash("Search name, set, or number...")}
          className={`w-full rounded-xl border border-[var(--border)] bg-[rgba(7,11,18,0.72)] text-[var(--text)] outline-none focus:border-[var(--teal)] ${
            large ? "px-4 py-3.5 text-base" : "px-3 py-2.5 text-sm"
          }`}
          aria-autocomplete="list"
          aria-controls={listId}
          role="combobox"
          aria-expanded={open}
        />
      </form>
      {open && hits.length > 0 && (
        <ul
          id={listId}
          className="absolute z-30 mt-2 max-h-80 w-full overflow-auto rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-xl"
        >
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-[rgba(45,212,191,0.08)]"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpen(false);
                  router.push(`/cards/${encodeCardId(h.id)}`);
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {h.name_en || h.name}
                  </span>
                  <span className="muted block truncate text-xs">
                    {languageBadge(h.language)} · {h.set_name} · #{h.number}
                  </span>
                </span>
                <span className="shrink-0 text-[0.7rem] text-[var(--text-muted)]">
                  {h.priced ? "Free price" : "Unpriced"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
