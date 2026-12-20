import { NfaBanner } from "@/components/NfaBanner";

export default function MethodologyPage() {
  return (
    <article className="prose">
      <p className="eyebrow">How ranks work</p>
      <h1>Methodology</h1>
      <NfaBanner />
      <p>
        PokeVestor ranks Pokemon TCG cards using public catalog and market snapshots. It is a research aid — helpful for
        exploring ideas, not a prediction engine or personal investment advice.
      </p>

      <h2>Data</h2>
      <ul>
        <li>Catalog: CardCorpus open JSON for English, Japanese, Chinese Simplified, and Traditional Chinese.</li>
        <li>Prices: CardCorpus free TCGPlayer (USD) and Cardmarket (EUR) daily snapshots.</li>
        <li>FX: Frankfurter / ECB rates, cached for display in USD, GBP, EUR, CAD, AUD, and JPY.</li>
        <li>Refresh: the live site re-pulls the free catalog and prices about once a day so the as-of date stays current.</li>
      </ul>

      <h2>Formula v1</h2>
      <p>
        <code>score = trend - volatility + liquidity</code>
      </p>
      <ul>
        <li>Trend comes from free 30-day change for months, or ~365-day history when available for years.</li>
        <li>Volatility penalizes noisy short moves.</li>
        <li>Liquidity rewards multi-source quotes and non-penny prices.</li>
        <li>A liquidity gate keeps ultra-thin quotes out of the pick list.</li>
      </ul>

      <h2>Formula v2</h2>
      <p>Starts from v1, then adds small boosts for:</p>
      <ul>
        <li>Pokemon popularity heuristics</li>
        <li>Card type / rarity / edition signals</li>
        <li>Set heat from average set-level change</li>
        <li>A tiny chart-shape match to recent strong risers</li>
      </ul>

      <h2>Filters</h2>
      <ul>
        <li>Language: All / English / Japanese / Chinese</li>
        <li>Era: Vintage is release before 2013-10-12 (pre-XY); Modern is XY onward</li>
        <li>Budget: Under $X (or local currency) keeps cards below the selected cap</li>
        <li>Horizon: Months vs Years</li>
      </ul>

      <h2>Gaps</h2>
      <p>
        Not every catalog card has a market price yet. Years ranks stay sparse until longer history is available.
        Confidence labels and pick journals are planned later once more snapshots accumulate.
      </p>
    </article>
  );
}
