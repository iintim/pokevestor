import { computeRanks } from "../src/lib/ranking/compute";
import { writeFxRates } from "../src/lib/data/fx";

async function refreshFx() {
  try {
    const res = await fetch(
      "https://api.frankfurter.app/latest?from=USD&to=GBP,EUR,CAD,AUD,JPY",
      { headers: { Accept: "application/json", "User-Agent": "PokeVestor/1.0" } },
    );
    if (!res.ok) throw new Error(`FX ${res.status}`);
    const fx = (await res.json()) as {
      date: string;
      rates: Record<string, number>;
    };
    writeFxRates({
      asOf: fx.date,
      base: "USD",
      source: "Frankfurter/ECB",
      rates: { USD: 1, ...fx.rates },
    });
    console.log(`FX updated ${fx.date}`);
  } catch (err) {
    console.warn("FX refresh skipped:", err);
  }
}

async function main() {
  await refreshFx();
  const ranks = computeRanks();
  console.log(
    JSON.stringify(
      {
        asOf: ranks.asOf,
        v1: {
          months: ranks.formulas.v1.months.length,
          years: ranks.formulas.v1.years.length,
        },
        v2: {
          months: ranks.formulas.v2.months.length,
          years: ranks.formulas.v2.years.length,
        },
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
