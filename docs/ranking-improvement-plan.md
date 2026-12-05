# Step 5 plan: Improve ranking (not built yet)

**Status:** Plan only — deferred until more price history exists.  
**Depends on:** more price snapshots over time (especially for years + confidence).  
**Decision (2026-12-02):** Do not implement yet. Archive currently has ~1 snapshot day, so confidence labels and pick-journal comparisons would not be meaningful enough.

## Goals
1. Make scores more trustworthy (less noisy free-data spikes).
2. Show how confident each pick is.
3. Track whether picks actually look good after more snapshots land.

---

## 1. Tune the score

**Keep v1 and v2 as labeled formulas**, then tighten both:

- **Noise gates:** stronger filters on absurd short-window jumps (already caps at ±250%); maybe also require min history points and dampen single-day spikes.
- **Liquidity weight:** prefer cards with multi-source prices (TCGPlayer + Cardmarket) more clearly.
- **V2 weight review:** after a few weeks of data, rebalance popularity / type / set / pattern so pattern-match stays small until history is deep.
- **Horizon-specific tuning:** months stays momentum-heavy; years (once available) should punish short-history cards harder and reward stable multi-month trends.
- **Optional:** soft penalty for ultra-illiquid pennies even if they pass the $5 floor.

**Deliverable:** documented weight table on Methodology + `compute:ranks` recomputed.

## 2. Confidence labels

Add a simple **confidence** next to each pick (not a second score war):

| Label | Meaning (plain English) |
| --- | --- |
| High | Enough history + multi-source price + not an extreme outlier |
| Medium | Usable price history, but short or single-source |
| Low | Thin history / high volatility / pattern match driving a lot of the boost |

**How to compute (sketch):**
- Start at Medium.
- +1 if history span and point count clear thresholds.
- +1 if both TCGPlayer and Cardmarket present.
- −1 if volatility high or v2 pattern boost is a large share of the score.
- −1 if abs(change%) is near the outlier gate.

Show on home list + card detail. Keep rationale text so users still see *why*.

## 3. Compare picks as more snapshots land

Build a lightweight **pick journal** (local JSON first, Postgres later):

1. On each successful `ingest:prices` / `compute:ranks`, snapshot top N picks per horizon+formula (card id, score, price, rank, date).
2. After later snapshots, show a small “How did last month’s picks do?” panel:
   - average % change of prior top 20
   - how many stayed in top 20
   - best / worst movers
3. Optional later: simple hit-rate chart (not financial advice — framed as model self-check).

This is the main way to **tune** weights with evidence instead of guessing.

## 4. Suggested build order (when approved)
1. Confidence labels on existing v1/v2 (low risk, visible).
2. Score tuning gates + methodology note.
3. Pick journal writer on ingest.
4. “Prior picks performance” panel on home or methodology.
5. Only then revisit v2 weights using journal stats.

## Out of scope for this step
- Paid historical APIs
- Accounts / watchlists
- Replacing v1/v2 with a black-box ML model

## Success check
- Users can see High/Medium/Low on picks and understand it.
- Methodology explains the new gates.
- After several ingest runs, Tim can compare “what we picked then” vs “what prices did next.”
