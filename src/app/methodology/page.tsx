import { NfaBanner } from "@/components/NfaBanner";

export default function MethodologyPage() {
  return (
    <article className="prose">
      <p className="eyebrow">How the rankings work</p>
      <h1>How it works</h1>
      <NfaBanner />
      <p>
        PokeYield uses two ranking methods, V1 and V2, to predict which Pokemon cards look strongest to invest in. Free
        accounts and logged-out visitors see V1. Members, including complimentary members, get V2. The rankings are a
        research starting point, not advice.
      </p>

      <h2>Where the numbers come from</h2>
      <ul>
        <li>Card names and sets come from CardCorpus, for English, Japanese, and Chinese cards.</li>
        <li>Prices come from TCGPlayer and Cardmarket, through CardCorpus.</li>
        <li>You can view prices in US dollars, pounds, euros, Canadian dollars, Australian dollars, or yen.</li>
        <li>The catalog and prices update about once a day.</li>
      </ul>

      <h2>V1</h2>
      <p>
        V1 is the ranking for free accounts and logged-out visitors. It ranks cards from recent price behaviour and how
        usable the current price is.
      </p>
      <ul>
        <li>Cards whose price has risen recently rank higher.</li>
        <li>Cards whose price has moved unevenly rank lower than cards with a steadier price.</li>
        <li>Cards with a clearer market price, quoted by more than one marketplace, rank slightly higher.</li>
        <li>Very low prices, and prices with too little support, are left out of the ranking.</li>
      </ul>

      <h2>V2</h2>
      <p>
        Members get V2. It starts from the V1 score, then adjusts the ranking for qualities that often matter to
        collectors and investors:
      </p>
      <ul>
        <li>Well-known Pokemon, and popular card types such as ex, GX, VMAX, and VSTAR</li>
        <li>Notable rarities and printings, including special illustrations, holos, first edition, and shadowless cards</li>
        <li>Whether prices in the same set have been rising or falling together</li>
        <li>Whether the card’s recent move looks similar to other strong risers</li>
      </ul>

      <h2>Filters</h2>
      <ul>
        <li>Method: V1 for everyone, and V2 for members</li>
        <li>Language: all cards, or English, Japanese, or Chinese</li>
        <li>Older cards were released before October 2013. Newer cards are from then on.</li>
        <li>Budget keeps cards under the price you pick</li>
        <li>Time: recent moves, or a longer view when there is enough price history</li>
      </ul>

      <h2>What is missing</h2>
      <p>
        Some cards do not have a price yet, so they cannot be ranked. The longer-term ranking needs more price history, so
        that list can be shorter.
      </p>
    </article>
  );
}
