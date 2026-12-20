import { connection } from "next/server";
import { NfaBanner } from "@/components/NfaBanner";
import { kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import { readMeta } from "@/lib/data/store";

export default async function AboutPage() {
  await connection();
  void kickRefreshIfStale();
  const meta = readMeta();
  return (
    <article className="prose">
      <p className="eyebrow">PokeVestor</p>
      <h1>About</h1>
      <NfaBanner />
      <p>
        PokeVestor helps collectors explore which Pokemon cards look interesting as investment research using only free
        public data.
      </p>
      <p>
        Catalog coverage at last refresh: {meta.totalCards.toLocaleString()} card rows across English, Japanese, and
        Chinese print lines, with {meta.priced.toLocaleString()} free-priced variants
        {meta.generatedAt ? ` (as of ${meta.generatedAt.slice(0, 10)})` : ""}.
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
        <li>Exchange rates: Frankfurter / European Central Bank</li>
      </ul>
      <h2>Disclaimer</h2>
      <p>
        Nothing on this site is financial, investment, or collecting advice. Markets move, free feeds can be incomplete,
        and past snapshots do not guarantee future results.
      </p>
      <p>
        Pokemon and Pokemon TCG characters, names, and related marks are trademarks of Nintendo / Creatures Inc. / GAME
        FREAK inc. PokeVestor is an unofficial fan project and is not affiliated with, endorsed, or sponsored by
        Nintendo, The Pokemon Company, or any marketplace.
      </p>
    </article>
  );
}
