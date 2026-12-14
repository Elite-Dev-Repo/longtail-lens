# Screenshots to capture

Three screenshots, saved in this folder with exactly these filenames — the
root `README.md` already references them:

| File | Shot |
| --- | --- |
| `1-report.png` | BONK report, top of page |
| `2-flags.png` | Risk checks / flags section with evidence figures |
| `3-pools-warnings.png` | Deepest pools + data-gap warnings on a thin token |

## Setup (once)

1. Run the app: `npm install`, then `npm run dev` — or use the deployed live
   demo URL so the screenshots match what judges will see.
2. Use a desktop browser window at a normal width (roughly 1280–1600px),
   zoom 100%. Make sure the whole report column is visible without horizontal
   scrolling.
3. If keyless rate limits slow things down, add a free CoinGecko Demo key to
   `.env` (`VITE_COINGECKO_API_KEY`) and restart the dev server. Never commit
   that key.
4. Capture with your OS screenshot tool (region/window capture is fine).
   PNG format, no browser chrome full of unrelated tabs — crop to the app.

## Shot 1 — `1-report.png` (BONK report top)

1. Paste the BONK mint into the input:
   `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`
2. Submit and wait for the report to fully load (headline stats + chart +
   score all populated, no spinners).
3. Scroll to the very top. Capture the header/input, token identity,
   headline stats (price, market cap, FDV, volume), the 7-day chart, and the
   risk score if it fits in frame.

This is the hero shot — it should read clearly as a thumbnail.

## Shot 2 — `2-flags.png` (flags with evidence)

1. Stay on the same BONK report.
2. Scroll to the risk checks section so several checks are visible with
   their pass/watch/flag states **and the evidence figure next to each one**
   (liquidity, mint/freeze authority, etc.).
3. Capture that section. The evidence figures are the point of this shot —
   if they're cut off or unreadable, zoom in slightly and retake.

## Shot 3 — `3-pools-warnings.png` (pools + warnings on a thin token)

1. Pick an obscure, thin-liquidity Solana token (shallow pools and/or no
   CoinGecko listing) and paste its mint. Test it once first so you know it
   loads and which warnings appear.
2. Submit, wait for the report, then scroll to the deepest-pools table and
   the data-gap warnings / flagged checks.
3. Capture a frame that shows the pools (reserves, volume, buy/sell flow)
   together with at least one visible warning or flag. If both won't fit in
   one frame, prioritise the warnings with part of the pools table visible.

## After capturing

- [ ] All three files exist in `docs/screenshots/` with the exact names
      above.
- [ ] Uncomment the image embeds in the root `README.md` Screenshots section
      and remove the TODO markers there.
- [ ] Upload the same three images to the Superteam submission if the form
      accepts image attachments.
- [ ] Eyeball each file once: text legible, no API keys, wallet addresses, or
      personal tabs visible anywhere in frame.
