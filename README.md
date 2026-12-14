# LongTail Lens

**Paste a Solana mint. Get a sourced due-diligence report — not a vibe.**

LongTail Lens turns a Solana mint address (or a CoinGecko coin id) into a single,
evidence-carrying report on a long-tail token: what it trades at, where its
liquidity actually sits, how its pools are flowing, and which deterministic
risk checks it passes or fails — each flag shown next to the figure that
triggered it. Built for the **Long Tail: CoinGecko API Hackathon on Solana**
(Superteam Earn), **Analytics** track: users read the report; a grounded data
pipeline underneath does the fetching, checking, and citing.

- **Live demo:** TODO — add deployed URL here before submitting
  (e.g. `https://longtail-lens.vercel.app`)
- **Hackathon:** Long Tail: CoinGecko API Hackathon on Solana (Superteam Earn)
- **Track:** Analytics
- **Deadline:** 15 December 2026, 23:59 UTC

## What it does

Paste a Solana mint address or a CoinGecko coin id and LongTail Lens produces:

- **Headline market data** — price, market cap, fully diluted valuation (FDV),
  and 24h volume.
- **A 7-day price chart** so recent movement is visible at a glance.
- **Deepest DEX pools** — the token's largest on-chain pools with reserves,
  volume, and buy/sell flow, so you can see where liquidity really lives
  rather than trusting a single aggregated number.
- **Deterministic risk checks** — liquidity depth, liquidity vs. market cap,
  pool concentration, volume turnover, buy/sell balance, mint authority,
  freeze authority, FDV overhang, and volatility. Every check carries its
  evidence figure; nothing is a black-box score.
- **A "why did it move" summary** that ties the recent price action to the
  numbers in the report (volume, flow balance, liquidity) instead of
  speculating.
- **Data-gap warnings** — when a source has no data for a token (no CoinGecko
  listing, no pools, missing fields), the report says so explicitly rather
  than silently omitting it.
- **Source links** for every section, so each figure can be verified at its
  origin.
- **Copy-as-Markdown memo** — one click copies the whole report as a Markdown
  memo you can paste into notes, a chat, or a research doc.

There is no backend, no account, and no paid service anywhere in the stack.
The browser talks directly to public APIs.

## Screenshots

> TODO: capture these before submitting — see
> [`docs/screenshots/README.md`](docs/screenshots/README.md) for exactly what
> to shoot and how.

| Screenshot | What it shows |
| --- | --- |
| `docs/screenshots/1-report.png` | TODO — full report for a well-known token (BONK): headline stats, 7-day chart, risk score |
| `docs/screenshots/2-flags.png` | TODO — risk checks section with evidence figures next to each flag |
| `docs/screenshots/3-pools-warnings.png` | TODO — deepest pools table plus data-gap warnings on a thin/obscure token |

<!-- TODO: uncomment once captured
![LongTail Lens report](docs/screenshots/1-report.png)
![Risk flags with evidence](docs/screenshots/2-flags.png)
![Pools and data-gap warnings](docs/screenshots/3-pools-warnings.png)
-->

## Setup

Requires Node.js (a current LTS) and npm.

```bash
# 1. Install dependencies
npm install

# 2. (Optional) configure environment variables
cp .env.example .env
#    Then edit .env — see "Configuration" below. The app works without this.

# 3. Run the dev server
npm run dev
```

Then open the URL Vite prints (typically `http://localhost:5173`).

### Production build

```bash
npm run build    # type-checks and builds a static site into dist/
npm run preview  # serve the production build locally to sanity-check it
```

The output in `dist/` is a fully static site — deploy it to any static host
(Vercel, Netlify, Cloudflare Pages, GitHub Pages) with build command
`npm run build` and output directory `dist`.

### Configuration

Both variables are optional; the app is designed to work keyless.

| Variable | Purpose |
| --- | --- |
| `VITE_COINGECKO_API_KEY` | Optional free CoinGecko **Demo** API key. Sent as the `x-cg-demo-api-key` header; raises the limit to 30 calls/min instead of the shared keyless limits. Get one at <https://www.coingecko.com/en/api>. |
| `VITE_SOLANA_RPC_URL` | Optional Solana JSON-RPC endpoint override. Defaults to the public mainnet RPC (`https://api.mainnet-beta.solana.com`). Point this at your own RPC if the public one is slow or rate-limited. |

> **Never commit a real API key.** `.env` is git-ignored; only `.env.example`
> (with placeholder values) belongs in the repo. Note that any `VITE_*`
> variable is embedded in the client bundle at build time, so a Demo key used
> in a public deployment is visible to visitors — use a throwaway Demo key,
> not a paid one.

## How CoinGecko API is used

CoinGecko is the market-data backbone of the report, via two of its public
APIs. Both were verified working keyless on 14 December 2026.

**CoinGecko public API** — `https://api.coingecko.com/api/v3`

- `GET /coins/{id}` — coin metadata and market data (price, market cap, FDV,
  volume, supply figures) when the input is, or resolves to, a CoinGecko coin
  id.
- `GET /coins/{id}/market_chart` — the price series behind the 7-day chart
  and the volatility check.
- `GET /simple/price` — lightweight spot-price lookups.

**GeckoTerminal onchain API** — `https://api.geckoterminal.com/api/v2`
(CoinGecko's onchain DEX data product)

- `GET /networks/solana/tokens/{mint}` — on-chain token data for a Solana
  mint: price, FDV/market cap, and aggregate DEX volume. This is what makes
  the app work for long-tail tokens that have no CoinGecko listing at all.
- `GET /networks/solana/tokens/{mint}/pools` — the token's DEX pools with
  reserves (liquidity), volume, and buy/sell transaction flow. This feeds the
  deepest-pools table and the liquidity, concentration, turnover, and
  buy/sell-balance checks.

**Keyless by design.** The hackathon's Analyst API key claim closed on
12 December 2026, so LongTail Lens is built to run on the public, keyless
endpoints. An optional free CoinGecko Demo key can be supplied via
`VITE_COINGECKO_API_KEY` (sent as the `x-cg-demo-api-key` header) to raise
limits to 30 calls/min; without it, the shared keyless rate limits apply and
the app surfaces that honestly instead of failing silently.

Attribution: the app footer links to
[CoinGecko](https://www.coingecko.com) and
[GeckoTerminal](https://www.geckoterminal.com), and each report section links
back to its source.

## How Solana is used

Solana is read directly, on-chain, from the browser — no indexer account and
no backend proxy.

- **Mint account inspection via JSON-RPC.** For a mint address, the app calls
  `getAccountInfo` (with `jsonParsed` encoding) on the mint account against a
  public Solana mainnet RPC endpoint. From the parsed mint data it reads:
  - **Mint authority** — whether new supply can still be minted, and by whom.
  - **Freeze authority** — whether holder accounts can be frozen.
  - **Decimals** and **total supply** — used to sanity-check FDV/supply
    figures from the market-data sources.
- **Configurable RPC.** The endpoint defaults to the public mainnet RPC and
  can be overridden with `VITE_SOLANA_RPC_URL` (e.g. your own node or a
  provider endpoint) without code changes.
- **Solscan deep link.** Every report links the mint to
  [Solscan](https://solscan.io) so a reader can verify the on-chain facts
  independently in one click.
- **DEX pool reality check.** Combined with GeckoTerminal's Solana pool data
  (above), the report shows where the token actually trades on Solana DEXes,
  how deep those pools are, and whether flow is buy- or sell-dominated.

The app is read-only: it never asks for a wallet connection, never signs
anything, and cannot move funds.

## How the risk score works

The score is **deterministic**: the same inputs always produce the same
result, and every component can be traced to a figure printed in the report.
There is no model, no sentiment, and no hidden weighting magic — each check
below is evaluated against the fetched data and reported as pass / watch /
flag **with its evidence figure attached** (for example, "liquidity is 1.8%
of market cap" rather than a bare red dot).

| Check | What it measures | Why it matters |
| --- | --- | --- |
| Liquidity depth | Total DEX pool reserves for the token | Thin liquidity means small trades move the price violently and exits are expensive. |
| Liquidity vs. market cap | Pool reserves as a share of market cap | A big market cap on tiny liquidity is a valuation that cannot be realised. |
| Pool concentration | Share of liquidity in the single deepest pool | If one pool holds nearly everything, that pool *is* the market — and its removal ends trading. |
| Volume turnover | 24h volume relative to liquidity / market cap | Distinguishes genuinely traded tokens from dormant or wash-traded ones. |
| Buy/sell balance | Buy vs. sell flow across pools | Persistently one-sided flow is distribution (or accumulation) in progress. |
| Mint authority | Whether minting is still possible on-chain | A live mint authority means supply can be inflated at any time. |
| Freeze authority | Whether accounts can be frozen on-chain | A live freeze authority means holders can be locked out of selling. |
| FDV overhang | FDV relative to market cap (unreleased supply) | Large overhang means future unlocks/emissions can dilute holders. |
| Volatility | Price movement over the 7-day window | Context for position sizing: how violently this token actually moves. |

The headline score aggregates these checks, but the report always shows the
individual checks and their evidence first — the score is a summary, not a
substitute for reading the flags. Where a check cannot be evaluated because
data is missing, it is reported as a data gap, not assumed to pass.

## Limitations

Honest constraints, by design and by free-tier reality:

- **Keyless rate limits.** Without a CoinGecko Demo key, requests share the
  public keyless limits; heavy use can hit `429` responses. The app reports
  this rather than spinning forever, and a free Demo key (30 calls/min) is
  supported via `VITE_COINGECKO_API_KEY`.
- **Public RPC latency.** The default public Solana RPC can be slow or
  throttled under load, which delays the mint/freeze-authority section.
  `VITE_SOLANA_RPC_URL` lets you point at a faster endpoint.
- **No holder-concentration data.** Top-holder distribution is not available
  on the free/keyless tiers used here, so the report does not claim to assess
  whale concentration. This is stated in the report's data-gap warnings.
- **Long-tail coverage varies.** Very new or illiquid tokens may have no
  CoinGecko listing and few or no indexed pools; the report degrades to
  whatever on-chain and GeckoTerminal data exists and labels the gaps.
- **Not financial advice.** LongTail Lens is a research and due-diligence
  aid. A clean report does not make a token safe, and a flagged report does
  not make it a scam. Always verify figures at the linked sources and do
  your own research before putting money anywhere.

## Tech stack

- **React + TypeScript + Vite** — single-page app, static build.
- **No backend** — all data fetching happens client-side.
- **No paid services** — CoinGecko public API, GeckoTerminal onchain API, and
  public Solana JSON-RPC, all keyless by default.
- Deployable to any static host from the `dist/` output.

## Built during the hackathon

LongTail Lens was built on **14 December 2026** for the Long Tail: CoinGecko
API Hackathon on Solana (Superteam Earn), ahead of the 15 December 2026
23:59 UTC deadline. Data-source availability (keyless CoinGecko and
GeckoTerminal endpoints, public Solana RPC) was verified live on the day.

## Licence

MIT — see [`LICENSE`](LICENSE).
