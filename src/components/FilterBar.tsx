import Link from "next/link";
import { budgetPresets, buildQuery } from "@/lib/filters";
import type { CurrencyCode, EraFilter, Formula, Horizon, LangFilter } from "@/lib/types";
import { formatMoney } from "@/lib/format";

type Props = {
  basePath: string;
  currency: CurrencyCode;
  formula?: Formula;
  horizon?: Horizon;
  lang: LangFilter;
  era: EraFilter;
  maxPrice: number | null;
  showFormula?: boolean;
  q?: string;
};

function Chip({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`chip${active ? " chip--active" : ""}`} prefetch={false}>
      {children}
    </Link>
  );
}

export function FilterBar({
  basePath,
  currency,
  formula = "v1",
  horizon = "months",
  lang,
  era,
  maxPrice,
  showFormula = true,
  q,
}: Props) {
  const common = {
    formula,
    horizon,
    lang: lang === "all" ? null : lang,
    era: era === "all" ? null : era,
    maxPrice: maxPrice != null ? String(maxPrice) : null,
    q: q || null,
  };

  const budgets = budgetPresets(currency);

  return (
    <div className="filter-bar">
      {showFormula ? (
        <div className="filter-group">
          <span className="filter-label">Formula</span>
          <div className="chip-row">
            <Chip href={`${basePath}${buildQuery({ ...common, formula: "v1" })}`} active={formula === "v1"}>
              Formula v1
            </Chip>
            <Chip href={`${basePath}${buildQuery({ ...common, formula: "v2" })}`} active={formula === "v2"}>
              Formula v2
            </Chip>
          </div>
        </div>
      ) : null}

      {showFormula ? (
        <div className="filter-group">
          <span className="filter-label">Horizon</span>
          <div className="chip-row">
            <Chip href={`${basePath}${buildQuery({ ...common, horizon: "months" })}`} active={horizon === "months"}>
              Months
            </Chip>
            <Chip href={`${basePath}${buildQuery({ ...common, horizon: "years" })}`} active={horizon === "years"}>
              Years
            </Chip>
          </div>
        </div>
      ) : null}

      <div className="filter-group">
        <span className="filter-label">Language</span>
        <div className="chip-row">
          {(
            [
              ["all", "All"],
              ["en", "English"],
              ["ja", "Japanese"],
              ["zh", "Chinese"],
            ] as const
          ).map(([value, label]) => (
            <Chip
              key={value}
              href={`${basePath}${buildQuery({ ...common, lang: value === "all" ? null : value })}`}
              active={lang === value}
            >
              {label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">Era</span>
        <div className="chip-row">
          {(
            [
              ["all", "All"],
              ["vintage", "Vintage"],
              ["modern", "Modern"],
            ] as const
          ).map(([value, label]) => (
            <Chip
              key={value}
              href={`${basePath}${buildQuery({ ...common, era: value === "all" ? null : value })}`}
              active={era === value}
            >
              {label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">Budget</span>
        <div className="chip-row">
          <Chip href={`${basePath}${buildQuery({ ...common, maxPrice: null })}`} active={maxPrice == null}>
            Any
          </Chip>
          {budgets.map((cap) => (
            <Chip
              key={cap}
              href={`${basePath}${buildQuery({ ...common, maxPrice: String(cap) })}`}
              active={maxPrice === cap}
            >
              Under {formatMoney(cap, currency)}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}
