import fs from "node:fs";
import path from "node:path";
import type { CardPrice, PricesFile } from "@/lib/types";

const PRICES_PATH = path.join(process.cwd(), "data", "market", "prices.json");

const EMPTY: PricesFile = {
  asOf: null,
  source: "CardCorpus free TCGPlayer/Cardmarket",
  cards: {},
};

export function getPricesPath(): string {
  return PRICES_PATH;
}

export function loadPrices(): PricesFile {
  try {
    if (!fs.existsSync(PRICES_PATH)) return EMPTY;
    const raw = JSON.parse(fs.readFileSync(PRICES_PATH, "utf8")) as PricesFile;
    return {
      asOf: raw.asOf ?? null,
      source: raw.source ?? EMPTY.source,
      cards: raw.cards ?? {},
    };
  } catch {
    return EMPTY;
  }
}

export function getCardPrice(id: string): CardPrice | null {
  return loadPrices().cards[id] ?? null;
}

export function writePrices(file: PricesFile): void {
  fs.mkdirSync(path.dirname(PRICES_PATH), { recursive: true });
  fs.writeFileSync(PRICES_PATH, JSON.stringify(file) + "\n");
}
