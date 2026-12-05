import { Suspense } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { DisclaimerBanner } from "@/components/DisclaimerBanner";
import { getCurrencyContext } from "@/lib/currency";
import { shortDash } from "@/lib/format";

async function Body() {
  const { currency } = await getCurrencyContext();
  return (
    <>
      <SiteHeader currency={currency} active="/about" />
      <main className="shell flex-1 py-8 max-w-3xl">
        <h1 className="text-3xl font-bold">About PokeVestor</h1>
        <p className="muted mt-2 text-lg">
          {shortDash(
            "PokeVestor is a Pokemon TCG investment signal lab. Find cards with free multi-horizon ranks, then verify them against labeled market evidence.",
          )}
        </p>

        <div className="mt-6">
          <DisclaimerBanner />
        </div>

        <section className="mt-8 space-y-4 leading-relaxed">
          <h2 className="text-xl font-bold">Attribution</h2>
          <p className="muted">
            Card catalog, images, and free market aggregates are provided by{" "}
            <a
              className="text-[var(--teal)] underline"
              href="https://pokemon.cardcorpus.com/"
              target="_blank"
              rel="noreferrer"
            >
              CardCorpus
            </a>{" "}
            under{" "}
            <a
              className="text-[var(--teal)] underline"
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
            . FX via Frankfurter / European Central Bank.
          </p>
          <p className="muted">
            Pokemon and Pokemon TCG characters, names, and related marks are
            trademarks of Nintendo / Creatures Inc. / GAME FREAK inc. PokeVestor
            is an unofficial fan project and is not affiliated with, endorsed,
            or sponsored by Nintendo, The Pokemon Company, or any marketplace.
          </p>
          <h2 className="text-xl font-bold">Sources</h2>
          <ul className="muted list-disc pl-5 space-y-1">
            <li>CardCorpus free catalog JSON</li>
            <li>CardCorpus free TCGPlayer / Cardmarket price feeds</li>
            <li>Frankfurter ECB exchange rates</li>
          </ul>
        </section>
      </main>
    </>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<div className="shell py-20 muted">Loading...</div>}>
      <Body />
    </Suspense>
  );
}
