import {
  BudgetFilter,
  EraFilterControl,
  FormulaFilter,
  HorizonFilter,
  LanguageFilter,
  type FilterState,
} from "@/components/filters";
import type { CurrencyCode } from "@/lib/types";

export function FiltersBar({
  basePath,
  state,
  currency,
  showFormula = true,
  extra,
}: {
  basePath: string;
  state: FilterState;
  currency: CurrencyCode;
  showFormula?: boolean;
  extra?: Record<string, string | undefined>;
}) {
  return (
    <div className="filter-row">
      {showFormula && (
        <FormulaFilter basePath={basePath} state={state} extra={extra} />
      )}
      <HorizonFilter basePath={basePath} state={state} extra={extra} />
      <LanguageFilter basePath={basePath} state={state} extra={extra} />
      <EraFilterControl basePath={basePath} state={state} extra={extra} />
      <BudgetFilter
        basePath={basePath}
        state={state}
        currency={currency}
        extra={extra}
      />
    </div>
  );
}
