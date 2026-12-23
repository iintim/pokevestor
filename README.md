# PokeYield

Find the best Pokemon cards to invest in using free English, Japanese, and Chinese catalog + market snapshots.

**Not financial advice.**

## Stack

- Next.js App Router + TypeScript + Tailwind
- Free data: [CardCorpus](https://www.cardcorpus.com/) (CC BY 4.0) + Frankfurter / ECB FX
- Precomputed v1 / v2 ranks for months and years horizons

## Scripts

```bash
npm install
npm run ingest:all   # catalog + prices + ranks
npm run build
npm run start
```

## Features

- Language filter: All / English / Japanese / Chinese
- Era filter: Vintage (pre-XY, before 2013-10-12) / Modern
- Budget filter: Under $X in the selected currency
- Currency switcher: USD, GBP, EUR, CAD, AUD, JPY
- Formula tabs: v1 (`trend - volatility + liquidity`) and v2 (+ popularity / type / set / pattern)
- Typeahead search with prefix and fuzzy matching; same-name hits put English first, then a market-heat proxy from reliable quotes, release recency, and 30-day movement
- Daily refresh of the free CardCorpus catalog and prices

The live site is https://pokeyield.co.uk and deploys from `main` on Vercel. Vercel functions cannot keep a refreshed catalog in memory or on disk after a request ends, and the snapshot is too large for the 2 MB shared cache. The daily GitHub Action re-ingests the free feeds, commits the snapshot to `main`, and Vercel redeploys so the live as-of date moves. A long-lived `next start` process can still refresh in memory between deploys.
