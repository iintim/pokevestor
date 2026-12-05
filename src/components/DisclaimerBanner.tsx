import { shortDash } from "@/lib/format";

export function DisclaimerBanner({ compact = false }: { compact?: boolean }) {
  return (
    <div className="panel px-4 py-3 text-sm leading-relaxed">
      <p>
        <span className="price font-bold">Not financial advice.</span>{" "}
        <span className="muted">
          {shortDash(
            compact
              ? "Ranks are experimental signals from free market data. Past performance does not guarantee future results."
              : "PokeVestor ranks are experimental signals built from free CardCorpus market feeds. Past price moves do not guarantee future returns. Do your own research before buying or selling.",
          )}
        </span>
      </p>
    </div>
  );
}
