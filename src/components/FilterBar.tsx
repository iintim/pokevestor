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
  canUseV2?: boolean;
  q?: string;
};

function SegLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={active ? "active" : undefined} prefetch={false}>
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
  canUseV2 = false,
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
    <div className="filter-row">
      {showFormula ? (
        <div className="filter-group">
          <span className="filter-label">Ranking</span>
          <div className="seg">
            <SegLink href={`${basePath}${buildQuery({ ...common, formula: "v1" })}`} active={formula === "v1"}>
              V1
            </SegLink>
            {canUseV2 ? (
              <SegLink href={`${basePath}${buildQuery({ ...common, formula: "v2" })}`} active={formula === "v2"}>
                V2
              </SegLink>
            ) : (
              <SegLink href="/dashboard" active={false}>
                V2 · members
              </SegLink>
            )}
          </div>
        </div>
      ) : null}

      {showFormula ? (
        <div className="filter-group">
          <span className="filter-label">Time</span>
          <div className="seg">
            <SegLink href={`${basePath}${buildQuery({ ...common, horizon: "months" })}`} active={horizon === "months"}>
              Recent
            </SegLink>
            <SegLink href={`${basePath}${buildQuery({ ...common, horizon: "years" })}`} active={horizon === "years"}>
              Longer
            </SegLink>
          </div>
        </div>
      ) : null}

      <div className="filter-group">
        <span className="filter-label">Language</span>
        <div className="seg">
          {(
            [
              ["all", "All"],
              ["en", "English"],
              ["ja", "Japanese"],
              ["zh", "Chinese"],
            ] as const
          ).map(([value, label]) => (
            <SegLink
              key={value}
              href={`${basePath}${buildQuery({ ...common, lang: value === "all" ? null : value })}`}
              active={lang === value}
            >
              {label}
            </SegLink>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">Age</span>
        <div className="seg">
          {(
            [
              ["all", "All"],
              ["vintage", "Older"],
              ["modern", "Newer"],
            ] as const
          ).map(([value, label]) => (
            <SegLink
              key={value}
              href={`${basePath}${buildQuery({ ...common, era: value === "all" ? null : value })}`}
              active={era === value}
            >
              {label}
            </SegLink>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">Budget</span>
        <div className="seg">
          <SegLink href={`${basePath}${buildQuery({ ...common, maxPrice: null })}`} active={maxPrice == null}>
            Any
          </SegLink>
          {budgets.map((cap) => (
            <SegLink
              key={cap}
              href={`${basePath}${buildQuery({ ...common, maxPrice: String(cap) })}`}
              active={maxPrice === cap}
            >
              Under {formatMoney(cap, currency).replace(/\.00$/, "")}
            </SegLink>
          ))}
        </div>
      </div>
    </div>
  );
}
