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
- Formula tabs: v1 (`trend - volatility + liquidity`) for free and logged-out visitors, and v2 (+ popularity / type / set / pattern) for members, including complimentary members
- Typeahead search with prefix and fuzzy matching; same-name hits put English first, then a market-heat proxy from reliable quotes, release recency, and 30-day movement
- Daily refresh of the free CardCorpus catalog and prices

The live site is https://pokeyield.co.uk and deploys from `main` on Vercel. Vercel functions cannot keep a refreshed catalog in memory or on disk after a request ends, and the snapshot is too large for the 2 MB shared cache. The daily GitHub Action re-ingests the free feeds, commits the snapshot to `main`, and Vercel redeploys so the live as-of date moves. A long-lived `next start` process can still refresh in memory between deploys.

## Accounts

People can create an account with a username, email, and password, then keep a portfolio and a wishlist. Signup asks them to repeat the password and rejects the form if the two passwords do not match. After signup, PokeYield emails a 6-digit code from `EMAIL_FROM`. The new account cannot be used until that code is entered.

A verified account can reset a forgotten password from the login page. PokeYield emails a reset code to the verified address. The request does not say whether an unknown email exists. Accounts with no verified email cannot reset by email until they add and verify one.

When someone is logged in, the Account control opens a menu with Dashboard, Change password, Change username, Manage email alerts, Marketing preferences, and Log out. Changing the password emails a 6-digit code to the verified address, then asks for the code, a new password of 8 to 200 characters, and a matching repeat. Changing the username keeps the existing rule: 3 to 32 letters, numbers, or underscores, and the name must not already be taken. Members can review the email alerts set on wishlist cards, change the alert type or target price, or remove an alert. Free and logged-out visitors who open Manage email alerts are told that membership is required.

Accounts created before email signup can still log in. They are asked to add and verify an email. Free logged-in accounts can use a wishlist and a portfolio. Members, including complimentary members, can set email alerts on wishlist cards and choose the alert types: a target price, a price drop, or a new site low since the alert was set. A true all-time low is not offered, because PokeYield stores the current daily snapshot rather than a complete all-time series. A verified email is required before a member receives those alerts.

Logged-in users can start a £2 a month Stripe membership. Members get the existing V2 ranking and email alerts. Free and logged-out visitors keep V1. Free accounts do not receive price-alert emails. Existing alert settings stay stored if an account later leaves membership. Sending stays members-only. Free and logged-out visitors still see the V2 and email-alert controls, and pressing them shows that membership is required. Checkout uses Stripe-hosted Checkout in subscription mode. Members manage or cancel from the Stripe customer portal.

A complimentary membership is stored on the account separately from Stripe. It has no payment and no end date. Stripe webhooks can still record a canceled subscription, and V2 stays unlocked while the complimentary flag is set.

Stripe mode is chosen only by the environment variables. Sandbox keys and live keys both work. Do not hardcode keys or price IDs in the app.

Set these for membership:

- `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` (sandbox or live keys from the same Stripe mode)
- `STRIPE_PRICE_ID` (the membership price for that same Stripe mode). If unset, checkout falls back to the sandbox membership price so current production sandbox checkout keeps working.
- `STRIPE_WEBHOOK_SECRET` after the webhook endpoint is added. If this secret is missing, the rest of the app still builds, and membership can still be marked active from the Checkout success page.

When switching production to live Stripe, replace all four values together. The live membership price id is `price_1UqJ7RP2PsIIrNXrTYaVkEX6`. Put that value in `STRIPE_PRICE_ID`. The app still reads the price from `STRIPE_PRICE_ID` and does not hardcode the live price.

Webhook URL after this change is deployed: `https://pokeyield.co.uk/api/stripe/webhook`

Events to subscribe:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

Until production environment variables are replaced, keep the current sandbox keys on Vercel. Production checkout continues to work with those sandbox keys after this change.

There is no receipt email yet. Stripe Checkout can still email a receipt if that is enabled in the Stripe dashboard.

Local `next dev` stores accounts in `data/accounts.sqlite`. On Vercel that file would disappear, so production needs a free [Turso](https://turso.tech/) database.

Set these on Vercel before accounts can work:

- `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for persistent account storage
- `AUTH_SECRET` for signing sessions and verification codes
- `RESEND_API_KEY` and `EMAIL_FROM` so signup, verification, password reset, and price alerts can send through [Resend](https://resend.com/)
- Optional `CRON_SECRET` if you want the daily `/api/alerts/check` job to require that bearer token. If it is unset, the route accepts `AUTH_SECRET` or a Vercel Cron request.
- `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, and `STRIPE_PRICE_ID` for membership checkout. Sandbox and live keys both work; use one Stripe mode for all four Stripe variables.
- `STRIPE_WEBHOOK_SECRET` once the Stripe webhook is added for that same mode. The site still builds without it.

A Vercel cron checks price alerts daily at 08:00 UTC, after the catalog refresh and Vercel redeploy. Opening the dashboard or wishlist also checks that account's alerts.

## Marketing emails

Signup includes a tickbox, ticked by default, for PokeYield marketing emails. The same tickbox sits at the bottom of every page. A logged-out visitor who ticks it is asked for an email. A logged-in user who ticks it turns the preference on for that account. Marketing preferences in the Account menu can turn the emails on or off.

Weekly emails go only to people who opted in. They cover the latest price snapshot, a short news note from that snapshot, the strongest cards on the current V1 months ranking, and top performers for the week and the month. Week moves come from CardCorpus daily price history. Month moves use the site `change30d` prices. Each marketing email keeps the existing not-financial-advice wording and includes an unsubscribe link.

Occasional membership emails describe the £2 a month membership, what it includes, and the free vs paid comparison. They go only to opted-in people who are not already members, and no more often than every 28 days.

A Vercel cron runs `/api/marketing/send` on Mondays at 09:00 UTC. Set `MARKETING_MAIL_DISABLED=1` to build the recipient list without sending. Do not send real marketing email while testing.
