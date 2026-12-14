# LongTail Lens — Superteam Submission Draft

Hackathon: **Long Tail: CoinGecko API Hackathon on Solana** (Superteam Earn)
Deadline: **15 December 2026, 23:59 UTC**
Submitter: Oyenekan — Superteam `@oyenekan`, GitHub `Elite-Dev-Repo`

Copy the fields below into the Superteam submission form. Replace every
`TODO` before submitting.

---

## Title

LongTail Lens

## Track

Analytics

## One-line pitch

Paste a Solana mint and get a sourced due-diligence report — market data,
deepest DEX pools, and deterministic risk flags with the evidence figure next
to every flag.

## Description

Long-tail Solana tokens are usually bought on a ticker and a vibe, because
doing real due diligence means stitching together a price site, a DEX
explorer, and a block explorer by hand. LongTail Lens collapses that into one
report: paste a Solana mint address (or a CoinGecko coin id) and it returns
price, market cap, FDV, volume, a 7-day chart, the token's deepest DEX pools
with reserves and buy/sell flow, and a "why did it move" summary grounded in
those numbers. Underneath sits a deterministic checking pipeline — liquidity
depth, liquidity vs. market cap, pool concentration, volume turnover,
buy/sell balance, mint and freeze authority, FDV overhang, and volatility —
where every flag carries its evidence figure and every section links to its
source. Missing data is reported as an explicit gap, never silently treated
as a pass, and the whole report copies out as a Markdown memo in one click.
Market data comes from the CoinGecko API, on-chain DEX data from
GeckoTerminal (CoinGecko's onchain product), and mint/freeze authority is
read directly from Solana via public JSON-RPC — all keyless, no backend, no
paid services, so anyone can run or deploy it as a static site.

*(~185 words)*

## Links checklist

- [ ] **Live demo:** TODO — paste deployed URL (must open without login)
- [ ] **Public GitHub repo:** TODO — `https://github.com/Elite-Dev-Repo/<repo-name>`
      (must be public; check in an incognito window)
- [ ] **Demo video (≤3 min, public):** TODO — YouTube / Loom / X link
      (script in `docs/DEMO_SCRIPT.md`)
- [ ] **Screenshots:** TODO — captured per `docs/screenshots/README.md` and
      uploaded to the submission / referenced in the repo README

## Remaining steps checklist

Work top to bottom; everything must be done before **15 Dec 2026 23:59 UTC**.
Aim to submit hours early, not minutes.

- [ ] **Capture screenshots** — the 3 shots in `docs/screenshots/README.md`
      (`1-report.png`, `2-flags.png`, `3-pools-warnings.png`), then uncomment
      the image embeds in the README.
- [ ] **Deploy the live demo** — static hosting (Vercel or Netlify):
      build command `npm run build`, output directory `dist`. No server or
      environment variables are required (keyless by design); if you set
      `VITE_COINGECKO_API_KEY`, use a throwaway free Demo key only — it is
      embedded in the client bundle and visible to visitors.
- [ ] **Smoke-test the deployed URL** — run one known token (BONK mint
      `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`) and one thin token end
      to end on the live site, in an incognito window.
- [ ] **Publish the repo** — public GitHub repo under **Elite-Dev-Repo**,
      including `README.md`, `LICENSE`, `docs/`, and `.env.example`.
      Confirm the README's live-demo link and screenshots are filled in.
- [ ] **Record and upload the video** — follow `docs/DEMO_SCRIPT.md`
      (≤3 minutes, 1080p), upload publicly to YouTube/Loom/X, verify the
      link opens logged-out.
- [ ] **Link a Solana payout wallet** — on the Superteam profile
      (`@oyenekan`), so any prize can actually be paid out.
- [ ] **Fill every TODO** in this file and the README (demo URL, repo URL,
      video URL, screenshots).
- [ ] **Submit on Superteam Earn** — title, Analytics track, pitch,
      description, and all links above — **before 15 Dec 2026 23:59 UTC**.
- [ ] **Verify the submission** — reopen the submitted entry and click every
      link as a judge would: demo loads, repo is public, video plays.

## ⚠️ Secrets warning

**Never commit API keys.** `.env` must stay git-ignored; only `.env.example`
with placeholder values goes in the repo. Before pushing, run
`git status` / `git diff` and confirm no real `VITE_COINGECKO_API_KEY` (or any
other credential) is staged. Remember that `VITE_*` variables are baked into
the deployed client bundle — a key used in the public demo is public, so use
only a free, disposable CoinGecko Demo key there, never a paid one.
