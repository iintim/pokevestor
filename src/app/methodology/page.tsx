import { NfaBanner } from "@/components/NfaBanner";

export default function MethodologyPage() {
  return (
    <article className="prose">
      <p className="eyebrow">How the lists work</p>
      <h1>How it works</h1>
      <NfaBanner />
      <p>
        PokeYield looks at recent Pokemon card prices and puts cards in order. Use the lists as a starting point for
        looking things up, not as advice.
      </p>

      <h2>Where the numbers come from</h2>
      <ul>
        <li>Card names and sets come from CardCorpus, for English, Japanese, and Chinese cards.</li>
        <li>Prices come from TCGPlayer and Cardmarket, through CardCorpus.</li>
        <li>You can view prices in US dollars, pounds, euros, Canadian dollars, Australian dollars, or yen.</li>
        <li>The catalog and prices update about once a day.</li>
      </ul>

      <h2>Simple list</h2>
      <p>This is the default list.</p>
      <ul>
        <li>Cards that rose recently rank higher.</li>
        <li>Cards whose prices jump around rank lower.</li>
        <li>Cards with a clearer price, from more than one shop, rank a little higher.</li>
        <li>Very cheap or thin prices are left out.</li>
      </ul>

      <h2>Extra list</h2>
      <p>This starts from the simple list, then gives a small extra bump for:</p>
      <ul>
        <li>Well-known Pokemon</li>
        <li>Notable rarities, such as special or first-edition cards</li>
        <li>Sets whose prices are moving together</li>
      </ul>

      <h2>Filters</h2>
      <ul>
        <li>Language: all cards, or English, Japanese, or Chinese</li>
        <li>Older cards were released before October 2013. Newer cards are from then on.</li>
        <li>Budget keeps cards under the price you pick</li>
        <li>Time: recent moves, or a longer view when there is enough history</li>
      </ul>

      <h2>What is missing</h2>
      <p>
        Some cards do not have a price yet. The longer-term list needs more price history, so it can look short.
      </p>
    </article>
  );
}
