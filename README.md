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
- Formula tabs: v1 (`trend - volatility + liquidity`) for free and logged-out visitors, and v2 (+ popularity / type / set / pattern) for active members
- Typeahead search with prefix and fuzzy matching; same-name hits put English first, then a market-heat proxy from reliable quotes, release recency, and 30-day movement
- Daily refresh of the free CardCorpus catalog and prices

The live site is https://pokeyield.co.uk and deploys from `main` on Vercel. Vercel functions cannot keep a refreshed catalog in memory or on disk after a request ends, and the snapshot is too large for the 2 MB shared cache. The daily GitHub Action re-ingests the free feeds, commits the snapshot to `main`, and Vercel redeploys so the live as-of date moves. A long-lived `next start` process can still refresh in memory between deploys.

## Accounts

People can create an account with a username, email, and password, then keep a portfolio and a wishlist. Signup asks them to repeat the password and rejects the form if the two passwords do not match. After signup, PokeYield emails a 6-digit code from `EMAIL_FROM`. The new account cannot be used until that code is entered.

A verified account can reset a forgotten password from the login page. PokeYield emails a reset code to the verified address. The request does not say whether an unknown email exists. Accounts with no verified email cannot reset by email until they add and verify one.

Accounts created before email signup can still log in. They are asked to add and verify an email. A verified email is required before a wishlist card can have a price alert. When the site price later crosses that target, PokeYield emails the account.

Logged-in users can start a £2 a month Stripe membership in sandbox mode. Active members get the existing V2 ranking. Free and logged-out visitors keep V1. Price alerts stay available to every logged-in user. Checkout uses Stripe-hosted Checkout in subscription mode. Members manage or cancel from the Stripe customer portal.

Set these for sandbox membership:

- `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` (sandbox keys)
- `STRIPE_PRICE_ID` (falls back to the sandbox membership price if unset)
- `STRIPE_WEBHOOK_SECRET` after the webhook endpoint is added. If this secret is missing, the rest of the app still builds, and membership can still be marked active from the Checkout success page.

Webhook URL after this change is deployed: `https://pokeyield.co.uk/api/stripe/webhook`

Events to subscribe:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

Live Stripe keys are refused until live payments are approved. Do not switch the Stripe account to live mode for this sandbox checkout.

There is no receipt email yet. Stripe Checkout can still email a receipt if that is enabled in the Stripe dashboard.

Local `next dev` stores accounts in `data/accounts.sqlite`. On Vercel that file would disappear, so production needs a free [Turso](https://turso.tech/) database.

Set these on Vercel before accounts can work:

- `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for persistent account storage
- `AUTH_SECRET` for signing sessions and verification codes
- `RESEND_API_KEY` and `EMAIL_FROM` so signup, verification, password reset, and price alerts can send through [Resend](https://resend.com/)
- Optional `CRON_SECRET` if you want the daily `/api/alerts/check` job to require that bearer token. If it is unset, the route accepts `AUTH_SECRET` or a Vercel Cron request.
- `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, and `STRIPE_PRICE_ID` for sandbox membership checkout
- `STRIPE_WEBHOOK_SECRET` once the Stripe sandbox webhook is added. The site still builds without it.

A Vercel cron checks price alerts daily at 06:45 UTC, after the catalog refresh. Opening the dashboard or wishlist also checks that account's alerts.
