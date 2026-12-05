import { buildQuery } from "@/lib/filters";
import type { EraFilter, LangFilter } from "@/lib/types";

export function SearchForm({
  q,
  lang,
  era,
  maxPrice,
}: {
  q: string;
  lang: LangFilter;
  era: EraFilter;
  maxPrice: number | null;
}) {
  return (
    <form className="search-form" action="/search" method="get">
      {lang !== "all" ? <input type="hidden" name="lang" value={lang} /> : null}
      {era !== "all" ? <input type="hidden" name="era" value={era} /> : null}
      {maxPrice != null ? <input type="hidden" name="maxPrice" value={maxPrice} /> : null}
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder="Search name, set, number…"
        aria-label="Search cards"
      />
      <button type="submit">Search</button>
      {q ? (
        <a className="button" href={`/search${buildQuery({ lang: lang === "all" ? null : lang, era: era === "all" ? null : era, maxPrice: maxPrice != null ? String(maxPrice) : null })}`} style={{ background: "transparent", color: "var(--muted)", border: "1px solid var(--line)" }}>
          Clear
        </a>
      ) : null}
    </form>
  );
}
