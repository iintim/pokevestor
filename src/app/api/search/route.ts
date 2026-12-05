import { NextResponse } from "next/server";
import { autocompleteCards } from "@/lib/data/cards";
import { loadPrices } from "@/lib/data/prices";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const prices = loadPrices();
  const rows = autocompleteCards(q, 12).map((c) => ({
    id: c.id,
    name: c.name,
    name_en: c.name_en,
    set_name: c.set_name_en || c.set_name,
    number: c.number,
    language: c.language,
    priced: !!prices.cards[c.id],
  }));
  return NextResponse.json({ results: rows });
}
