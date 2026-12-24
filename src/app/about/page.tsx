import { connection } from "next/server";
import { NfaBanner } from "@/components/NfaBanner";
import { readMeta } from "@/lib/data/store";

export default async function AboutPage() {
  await connection();
  const meta = readMeta();
  return (
    <article className="prose">
      <p className="eyebrow">PokeYield</p>
      <h1>About</h1>
      <NfaBanner />
      <p>
        PokeYield is a site for looking up Pokemon card prices and for seeing which cards it predicts are the best to
        invest in. You can search the catalog, browse the daily investment picks, and keep an account with a portfolio
        and a wishlist. Free accounts see the V1 ranking. A £2 a month membership, including complimentary membership,
        unlocks the V2 ranking and email alerts for tracked wishlist cards. New accounts confirm an emailed code. A
        verified email is needed before a member can receive those alerts.
      </p>
      <p>
        The catalog was last updated
        {meta.generatedAt ? ` on ${meta.generatedAt.slice(0, 10)}` : ""}. It includes{" "}
        {meta.totalCards.toLocaleString()} cards, and {meta.priced.toLocaleString()} of them have a price.
      </p>
      <h2>Credits</h2>
      <ul>
        <li>Built by Tim Tran</li>
        <li>
          Card and price data:{" "}
          <a href="https://www.cardcorpus.com/" target="_blank" rel="noreferrer">
            CardCorpus
          </a>{" "}
          (CC BY 4.0)
        </li>
        <li>Currency rates: Frankfurter and the European Central Bank</li>
      </ul>
      <h2>Disclaimer</h2>
      <p>
        Nothing on this site is financial, investment, or collecting advice. Prices move, some cards have no price, and
        past numbers do not tell you what happens next.
      </p>
      <p>
        Pokemon and Pokemon TCG names and artwork belong to Nintendo, Creatures Inc., and GAME FREAK. PokeYield is a fan
        project. It is not connected to Nintendo, The Pokemon Company, or any shop.
      </p>
    </article>
  );
}
