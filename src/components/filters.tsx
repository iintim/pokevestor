import Link from "next/link";
import type {
  CurrencyCode,
  EraFilter,
  FormulaId,
  HorizonId,
  LanguageFilter,
} from "@/lib/types";

export type FilterState = {
  formula: FormulaId;
  horizon: HorizonId;
  language: LanguageFilter;
  era: EraFilter;
  maxPrice?: number;
};

function hrefWith(
  basePath: string,
  current: FilterState,
  patch: Partial<FilterState>,
  extra?: Record<string, string | undefined>,
) {
  const next = { ...current, ...patch };
  const params = new URLSearchParams();
  if (next.formula !== "v1") params.set("formula", next.formula);
  if (next.horizon !== "months") params.set("horizon", next.horizon);
  if (next.language !== "all") params.set("lang", next.language);
  if (next.era !== "all") params.set("era", next.era);
  if (next.maxPrice) params.set("maxPrice", String(next.maxPrice));
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v) params.set(k, v);
      else params.delete(k);
    }
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

function Seg({
  label,
  options,
  value,
  makeHref,
}: {
  label: string;
  options: { id: string; label: string }[];
  value: string;
  makeHref: (id: string) => string;
}) {
  return (
    <div className="filter-group">
      <span className="filter-label">{label}</span>
      <div className="seg">
        {options.map((o) => (
          <Link
            key={o.id}
            href={makeHref(o.id)}
            className={value === o.id ? "active" : undefined}
            prefetch={false}
          >
            {o.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function FormulaFilter({
  basePath,
  state,
  extra,
}: {
  basePath: string;
  state: FilterState;
  extra?: Record<string, string | undefined>;
}) {
  return (
    <Seg
      label="Formula"
      value={state.formula}
      options={[
        { id: "v1", label: "v1" },
        { id: "v2", label: "v2" },
      ]}
      makeHref={(id) =>
        hrefWith(basePath, state, { formula: id as FormulaId }, extra)
      }
    />
  );
}

export function HorizonFilter({
  basePath,
  state,
  extra,
}: {
  basePath: string;
  state: FilterState;
  extra?: Record<string, string | undefined>;
}) {
  return (
    <Seg
      label="Horizon"
      value={state.horizon}
      options={[
        { id: "months", label: "Months" },
        { id: "years", label: "Years" },
      ]}
      makeHref={(id) =>
        hrefWith(basePath, state, { horizon: id as HorizonId }, extra)
      }
    />
  );
}

export function LanguageFilter({
  basePath,
  state,
  extra,
}: {
  basePath: string;
  state: FilterState;
  extra?: Record<string, string | undefined>;
}) {
  return (
    <Seg
      label="Language"
      value={state.language}
      options={[
        { id: "all", label: "All" },
        { id: "en", label: "EN" },
        { id: "ja", label: "JP" },
        { id: "zh", label: "CN" },
      ]}
      makeHref={(id) =>
        hrefWith(basePath, state, { language: id as LanguageFilter }, extra)
      }
    />
  );
}

export function EraFilterControl({
  basePath,
  state,
  extra,
}: {
  basePath: string;
  state: FilterState;
  extra?: Record<string, string | undefined>;
}) {
  return (
    <Seg
      label="Era"
      value={state.era}
      options={[
        { id: "all", label: "All" },
        { id: "vintage", label: "Vintage" },
        { id: "modern", label: "Modern" },
      ]}
      makeHref={(id) =>
        hrefWith(basePath, state, { era: id as EraFilter }, extra)
      }
    />
  );
}

const BUDGETS = [5, 10, 25, 50, 100, 250, 500];

export function BudgetFilter({
  basePath,
  state,
  currency,
  extra,
}: {
  basePath: string;
  state: FilterState;
  currency: CurrencyCode;
  extra?: Record<string, string | undefined>;
}) {
  const symbol =
    currency === "USD"
      ? "$"
      : currency === "GBP"
        ? "£"
        : currency === "EUR"
          ? "€"
          : currency === "JPY"
            ? "¥"
            : `${currency} `;

  return (
    <div className="filter-group">
      <span className="filter-label">Budget</span>
      <div className="seg flex-wrap">
        <Link
          href={hrefWith(basePath, state, { maxPrice: undefined }, {
            ...extra,
            maxPrice: undefined,
          })}
          className={!state.maxPrice ? "active" : undefined}
          prefetch={false}
        >
          Any
        </Link>
        {BUDGETS.map((b) => (
          <Link
            key={b}
            href={hrefWith(basePath, state, { maxPrice: b }, extra)}
            className={state.maxPrice === b ? "active" : undefined}
            prefetch={false}
          >
            Under {symbol}
            {b}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function parseFilters(
  sp: Record<string, string | string[] | undefined>,
): FilterState {
  const one = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const formula = one("formula") === "v2" ? "v2" : "v1";
  const horizon = one("horizon") === "years" ? "years" : "months";
  const langRaw = one("lang") ?? one("language");
  const language: LanguageFilter =
    langRaw === "en" || langRaw === "ja" || langRaw === "zh" ? langRaw : "all";
  const eraRaw = one("era");
  const era: EraFilter =
    eraRaw === "vintage" || eraRaw === "modern" ? eraRaw : "all";
  const maxRaw = one("maxPrice");
  const maxPrice = maxRaw ? Number(maxRaw) : undefined;
  return {
    formula,
    horizon,
    language,
    era,
    maxPrice: maxPrice && maxPrice > 0 ? maxPrice : undefined,
  };
}
