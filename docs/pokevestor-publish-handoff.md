# PokeVestor publish handoff

## Why this agent cannot finish publish alone

- Cloud agent run: https://cursor.com/agents/bc-6ea1a5bc-7909-5b07-ba32-bda13d3c550c
- `repoUrl` is null (started without a repository).
- GitHub account **iintim** is connected (MCP `get_me` works).
- This VM has **no** `gh` login, **no** `GH_TOKEN`/`GITHUB_TOKEN`, **no** `CURSOR_AUTH_TOKEN` for Origin.
- `publish-app` refuses when the run is not on a repository.
- Connecting Integrations alone does not give push credentials to a no-repo run.

## Local state ready to push

- App path: `/agent/pokemon-invest`
- Branch: `main`
- Commit: `8795d4e101e028f0fd1235aa7e7e2eadc4e49f65`
- EN catalog in `data/pokemon.db` (~20.7k cards)
- Partial EN prices in `data/market/prices.json` (~3k+ cards; ingest still running against flaky pokemontcg.io)
- JP/CN catalog+prices scripts present; may still need `ingest:catalog:langs` + `ingest:prices:langs` + `compute:ranks`

## What Tim should do (pick one)

### Path A — New agent on GitHub (recommended)

1. Create empty **public** repo: https://github.com/new → name `pokevestor`, no README/license/gitignore.
2. Open https://cursor.com/agents → New Agent → select **iintim/pokevestor**.
3. Prompt:

```text
Rebuild and publish PokeVestor (Pokemon TCG investment site) for public sharing.
Prior agent: https://cursor.com/agents/bc-6ea1a5bc-7909-5b07-ba32-bda13d3c550c
Handoff: /cursor/stores/.../docs/pokevestor-publish-handoff.md and docs/pokemon-card-investment-plan.md
Stack: Next.js App Router, Tailwind, better-sqlite3, Recharts, free data only (pokemon-tcg-data + CardCorpus + pokemontcg.io + Frankfurter).
Features: EN+JP+Chinese, currency switch, era + Under $X filters, v1/v2 ranks, NFA disclaimer.
Then commit/push and publish-app; I will confirm Public in the dialog.
```

### Path B — PAT so a fresh agent can create/push via `gh`

1. Create classic PAT with `repo` scope (do not paste into chat).
2. Cursor Dashboard → Cloud Agents → Secrets → add `GH_TOKEN`.
3. Start a **new** agent (existing runs do not receive new secrets).
4. Tell it to create/push `iintim/pokevestor` and publish.

## Publish reminder

In the Cursor publish dialog, choose **Public** so anyone with the link can open the site.
