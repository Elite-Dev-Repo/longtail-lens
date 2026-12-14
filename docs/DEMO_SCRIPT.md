# LongTail Lens — Demo Video Script

Target length: **≤ 3 minutes**. Record at **1080p** (1920×1080), browser
window maximised, zoom ~110–125% so text is readable in the recording.
Upload the finished video as a **public** link on YouTube, Loom, or X, and
paste that link into the Superteam submission (see `docs/SUBMISSION.md`).

## Before you record

- [ ] Run the app (`npm run dev`) or open the deployed live demo URL.
- [ ] Have the BONK mint ready to paste:
      `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`
- [ ] Have a second, obscure/thin-liquidity Solana token mint ready (any
      small long-tail token with shallow pools or no CoinGecko listing) —
      this is what shows off the warnings. Test it once before recording so
      you know it loads and which warnings appear.
- [ ] Do one full dry run so API responses are warm and you know the load
      times; if keyless rate limits bite, wait a minute or add a free
      CoinGecko Demo key to `.env` before recording.
- [ ] Close unrelated tabs/notifications; silence system notifications.
- [ ] Speak the narration lines as written (adjust numbers to what is
      actually on screen — never read out a figure that isn't visible).

## Script and shot list

### 0:00–0:15 — Hook

**Shot:** App home screen, empty input, cursor resting in the input field.

**Click:** Nothing yet. Let the title/tagline be readable.

**Say:**
> "Most long-tail Solana tokens get bought on a ticker and a vibe. LongTail
> Lens gives you the due diligence first: paste a mint address, get a sourced
> report — with the evidence next to every flag."

### 0:15–0:40 — Paste the BONK mint

**Shot:** Paste the BONK mint, submit, report loads.

**Click:** Click the input, paste
`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`, press Enter / click the
analyse button. Let the headline stats and 7-day chart settle on screen.

**Say:**
> "Here's BONK, by mint address. Price, market cap, FDV, 24-hour volume, and
> the 7-day chart — market data from the CoinGecko API, on-chain DEX data
> from GeckoTerminal, CoinGecko's onchain product. No account, no backend,
> no API key required."

### 0:40–1:15 — Risk score and flags, with evidence

**Shot:** Scroll to the risk score and the checks list. Pause on two or three
checks so the evidence figures are readable.

**Click:** Slow scroll to the risk section; hover/point at the mint-authority
and liquidity checks.

**Say:**
> "The risk score is deterministic — same data in, same score out. And it's
> not a black box: every check carries its evidence. Liquidity depth,
> liquidity versus market cap, pool concentration, volume turnover, buy/sell
> balance, FDV overhang, volatility — and mint and freeze authority, read
> directly from Solana over JSON-RPC. You can disagree with a threshold, but
> you can always see the number behind it."

### 1:15–1:35 — "Why did it move"

**Shot:** Scroll to the why-it-moved summary; keep it fully in frame.

**Click:** None — let it be read.

**Say:**
> "The 'why did it move' summary ties the recent price action back to the
> numbers in this report — volume, flow balance, liquidity — instead of
> inventing a narrative."

### 1:35–1:55 — Deepest pools

**Shot:** Scroll to the deepest-pools table: reserves, volume, buy/sell flow
per pool.

**Click:** Point at the top pool row, then at the buy/sell flow figures.

**Say:**
> "These are the deepest DEX pools, with reserves and buy/sell flow per pool,
> from GeckoTerminal's Solana data. This is where the liquidity actually is —
> and whether flow is coming in or going out."

### 1:55–2:15 — Copy-as-Markdown memo

**Shot:** Click the copy-memo button; briefly show the confirmation (and, if
time allows, paste into a notes app to prove it's real Markdown).

**Click:** Click "Copy as Markdown" (or equivalent). Optional: switch to a
text editor, paste, scroll two lines, switch back.

**Say:**
> "One click copies the whole report as a Markdown memo — flags, evidence,
> and source links included — ready to paste into your notes or share with
> your group chat before anyone apes."

### 2:15–2:45 — The thin token: warnings earn their keep

**Shot:** Clear the input, paste the obscure/thin token mint, submit. Scroll
to the flags and data-gap warnings; linger on the warnings.

**Click:** New search with the thin token's mint; scroll to the risk checks
and data-gap warnings.

**Say:**
> "Now the important case: a thin, obscure token. The flags light up with
> their evidence — shallow liquidity, concentrated pools — and where data
> simply doesn't exist, the report says so instead of guessing. Missing data
> is shown as a gap, never quietly treated as a pass."

### 2:45–3:00 — Close

**Shot:** Scroll back to the top of the report (or the home screen). End on
the app name and the source/attribution footer if visible.

**Click:** None.

**Say:**
> "LongTail Lens: CoinGecko and GeckoTerminal data, Solana read directly
> on-chain, deterministic checks with receipts. Paste the mint before you
> buy the story. Links are in the submission."

## After recording

- [ ] Watch it back once: audio clear, text legible at 1080p, under 3:00.
- [ ] Upload to YouTube, Loom, or X as a **public** (not unlisted/private
      where the platform distinguishes — if unlisted, confirm the link opens
      in a private/incognito window).
- [ ] Title it something like:
      `LongTail Lens — sourced due-diligence reports for Solana tokens (Long Tail Hackathon)`
- [ ] Paste the public video link into `docs/SUBMISSION.md` and the
      Superteam submission form.
