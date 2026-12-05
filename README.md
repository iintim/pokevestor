# PokeVestor

Pokemon TCG investment signals from **free** CardCorpus market data (TCGPlayer + Cardmarket aggregates). Not financial advice.

## Stack

- Next.js App Router + TypeScript + Tailwind CSS 4
- `better-sqlite3` catalog at `data/pokemon.db`
- Free prices / ranks / FX JSON under `data/market/`
- Recharts price history

## Develop

```bash
npm install
npm run migrate:schema   # creates empty DB schema
npm run dev
```

Production-style build (webpack; Turbopack CSS can 500 in some envs):

```bash
npm run build
npm start
```

## Ingest order

1. `npm run ingest:catalog` - English CardCorpus catalog → SQLite  
2. `npm run ingest:catalog:langs` - Japanese + zh-Hans + zh-Hant  
3. `npm run ingest:prices` - spot prices for all set catalogs (+ selective history)  
   - Alias: `npm run ingest:prices:langs`  
   - `SKIP_HISTORY=1` for spot-only; `HISTORY_LIMIT=2500` (default)  
4. `npm run compute:ranks` - rewrite `data/market/ranks.json` (v1 + v2) and refresh FX  

Expected runtime notes:

- Catalog EN: a few minutes (large JSON download + upsert)
- Catalog langs: several more minutes
- Prices: spot batches finish in tens of minutes depending on set count; history for ~2500 liquid cards can take much longer (resume-friendly via `data/market/ingest-progress.json`)

Commit `data/pokemon.db` and `data/market/{prices,ranks,fx}.json` so deploys work without re-ingest.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Top picks (formula, horizon, language, era, budget) |
| `/search` | Full catalog search + filters |
| `/cards/[id]` | Detail + chart + outlook (`id` URL-encoded) |
| `/methodology` | Horizons, formulas, free data, NFA |
| `/about` | CardCorpus CC BY 4.0 + Pokemon attribution |
| `/api/search?q=` | Autocomplete JSON |

## Brand

**PokeVestor** / TCG SIGNALS - dark navy, teal accents, gold prices.
