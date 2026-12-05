import fs from "node:fs";
import path from "node:path";
import type { FxFile } from "@/lib/types";

const FX_PATH = path.join(process.cwd(), "data", "market", "fx.json");

const FALLBACK: FxFile = {
  asOf: "1970-01-01",
  base: "USD",
  source: "fallback",
  rates: { USD: 1, GBP: 0.79, EUR: 0.92, CAD: 1.36, AUD: 1.5, JPY: 150 },
};

export function getFxPath(): string {
  return FX_PATH;
}

export function getFxRates(): FxFile {
  try {
    if (!fs.existsSync(FX_PATH)) return FALLBACK;
    const raw = JSON.parse(fs.readFileSync(FX_PATH, "utf8")) as FxFile;
    return {
      ...raw,
      rates: { USD: 1, ...raw.rates },
    };
  } catch {
    return FALLBACK;
  }
}

export function writeFxRates(fx: FxFile): void {
  fs.mkdirSync(path.dirname(FX_PATH), { recursive: true });
  fs.writeFileSync(FX_PATH, JSON.stringify(fx, null, 2) + "\n");
}
