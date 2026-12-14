import type { TokenReport } from './api';

export type FlagLevel = 'good' | 'warn' | 'bad' | 'info';

export interface Flag {
  level: FlagLevel;
  title: string;
  detail: string;
  /** The exact figure(s) behind the flag, so a reader can trace the claim. */
  evidence: string;
}

export interface Assessment {
  /** 0 (fragile) – 100 (robust), from the checks that had data. */
  score: number | null;
  grade: string;
  flags: Flag[];
  whyMoved: string[];
  checksRun: number;
  checksTotal: number;
}

export const fmtUsd = (v: number | null): string => {
  if (v === null) return '—';
  if (v !== 0 && Math.abs(v) < 0.01) return `$${v.toPrecision(3)}`;
  return `$${v.toLocaleString('en-US', { maximumFractionDigits: v >= 1000 ? 0 : 2 })}`;
};

export const fmtPct = (v: number | null, digits = 1): string =>
  v === null ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(digits)}%`;

function volatilityPct(series: Array<[number, number]>): number | null {
  if (series.length < 12) return null;
  const returns: number[] = [];
  for (let i = 1; i < series.length; i++) {
    const prev = series[i - 1][1];
    if (prev > 0) returns.push(Math.log(series[i][1] / prev));
  }
  if (returns.length < 10) return null;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance =
    returns.reduce((a, b) => a + (b - mean) ** 2, 0) / (returns.length - 1);
  // Hourly-ish samples over 7d → scale to a daily figure.
  return Math.sqrt(variance) * Math.sqrt(24) * 100;
}

/**
 * Deterministic, explainable checks. Every flag carries the figure behind it;
 * checks with no data are skipped (and counted), never guessed.
 */
export function assess(r: TokenReport): Assessment {
  const flags: Flag[] = [];
  let points = 0;
  let possible = 0;
  const award = (got: number, max: number) => {
    points += got;
    possible += max;
  };

  const topPool = r.pools[0] ?? null;
  const reserve = r.totalReserveUsd ?? topPool?.reserveUsd ?? null;

  // 1. Absolute liquidity depth.
  if (reserve !== null) {
    if (reserve >= 1_000_000) {
      award(20, 20);
      flags.push({ level: 'good', title: 'Deep onchain liquidity', detail: 'Over $1M sits in DEX reserves, so ordinary trade sizes should not move the price much.', evidence: `Total reserve ${fmtUsd(reserve)} (GeckoTerminal)` });
    } else if (reserve >= 100_000) {
      award(14, 20);
      flags.push({ level: 'info', title: 'Moderate liquidity', detail: 'Six-figure reserves: fine for small trades, slippage grows quickly beyond that.', evidence: `Total reserve ${fmtUsd(reserve)} (GeckoTerminal)` });
    } else if (reserve >= 10_000) {
      award(7, 20);
      flags.push({ level: 'warn', title: 'Thin liquidity', detail: 'Under $100k in reserves — a single modest sell can move this price hard.', evidence: `Total reserve ${fmtUsd(reserve)} (GeckoTerminal)` });
    } else {
      award(0, 20);
      flags.push({ level: 'bad', title: 'Very thin liquidity', detail: 'Under $10k in reserves. Treat any quoted price as fragile.', evidence: `Total reserve ${fmtUsd(reserve)} (GeckoTerminal)` });
    }
  }

  // 2. Liquidity vs market cap.
  if (reserve !== null && r.marketCapUsd) {
    const ratio = reserve / r.marketCapUsd;
    if (ratio >= 0.1) {
      award(15, 15);
      flags.push({ level: 'good', title: 'Liquidity backs the market cap', detail: 'Reserves are at least 10% of market cap — the valuation has real depth behind it.', evidence: `${fmtUsd(reserve)} reserve / ${fmtUsd(r.marketCapUsd)} mcap = ${(ratio * 100).toFixed(1)}%` });
    } else if (ratio >= 0.02) {
      award(9, 15);
      flags.push({ level: 'warn', title: 'Liquidity is small vs market cap', detail: 'Only a small slice of the headline valuation could actually be sold into pools.', evidence: `${fmtUsd(reserve)} reserve / ${fmtUsd(r.marketCapUsd)} mcap = ${(ratio * 100).toFixed(2)}%` });
    } else {
      award(2, 15);
      flags.push({ level: 'bad', title: 'Market cap dwarfs liquidity', detail: 'Under 2% of market cap sits in pools — the headline number is mostly paper.', evidence: `${fmtUsd(reserve)} reserve / ${fmtUsd(r.marketCapUsd)} mcap = ${(ratio * 100).toFixed(2)}%` });
    }
  }

  // 3. Pool concentration.
  if (topPool?.reserveUsd && reserve) {
    const share = topPool.reserveUsd / reserve;
    if (share >= 0.9 && r.pools.length > 1) {
      award(3, 10);
      flags.push({ level: 'warn', title: 'Liquidity concentrated in one pool', detail: 'One pool holds almost all reserves; if it is drained or migrates, price discovery breaks.', evidence: `${topPool.name} (${topPool.dex}) holds ${(share * 100).toFixed(0)}% of ${fmtUsd(reserve)}` });
    } else {
      award(10, 10);
      flags.push({ level: 'good', title: 'Liquidity spread across pools', detail: 'No single pool dominates reserves.', evidence: `Top pool ${topPool.name} (${topPool.dex}) holds ${(share * 100).toFixed(0)}% across ${r.pools.length} pools shown` });
    }
  }

  // 4. Volume turnover vs liquidity (wash/spike proxy).
  if (r.volume24hUsd !== null && reserve) {
    const turnover = r.volume24hUsd / reserve;
    if (turnover > 5) {
      award(2, 10);
      flags.push({ level: 'warn', title: 'Volume is many times the liquidity', detail: '24h volume above 5× reserves can mean churn, wash trading, or a genuine frenzy — check recent trades before trusting it.', evidence: `${fmtUsd(r.volume24hUsd)} 24h volume / ${fmtUsd(reserve)} reserve = ${turnover.toFixed(1)}×` });
    } else if (turnover >= 0.05) {
      award(10, 10);
      flags.push({ level: 'good', title: 'Healthy turnover', detail: 'Trading activity is proportionate to the liquidity available.', evidence: `${fmtUsd(r.volume24hUsd)} 24h volume / ${fmtUsd(reserve)} reserve = ${turnover.toFixed(2)}×` });
    } else {
      award(4, 10);
      flags.push({ level: 'info', title: 'Quiet trading', detail: 'Very little 24h volume relative to reserves — exits may be slow.', evidence: `${fmtUsd(r.volume24hUsd)} 24h volume / ${fmtUsd(reserve)} reserve = ${turnover.toFixed(3)}×` });
    }
  }

  // 5. Buy/sell balance (top pool, 24h).
  if (topPool?.buys24h != null && topPool?.sells24h != null && topPool.buys24h + topPool.sells24h > 0) {
    const total = topPool.buys24h + topPool.sells24h;
    const sellShare = topPool.sells24h / total;
    if (sellShare > 0.65) {
      award(3, 10);
      flags.push({ level: 'warn', title: 'Sellers dominating the top pool', detail: 'Most 24h trades in the deepest pool are sells.', evidence: `${topPool.sells24h.toLocaleString()} sells vs ${topPool.buys24h.toLocaleString()} buys (${(sellShare * 100).toFixed(0)}% sells, ${topPool.name})` });
    } else if (sellShare < 0.35) {
      award(7, 10);
      flags.push({ level: 'info', title: 'Buyers dominating the top pool', detail: 'Most 24h trades in the deepest pool are buys — momentum, or exit liquidity being provided. Context matters.', evidence: `${topPool.buys24h.toLocaleString()} buys vs ${topPool.sells24h.toLocaleString()} sells (${topPool.name})` });
    } else {
      award(10, 10);
      flags.push({ level: 'good', title: 'Balanced buy/sell flow', detail: 'Buys and sells are roughly even in the deepest pool over 24h.', evidence: `${topPool.buys24h.toLocaleString()} buys / ${topPool.sells24h.toLocaleString()} sells (${topPool.name})` });
    }
  }

  // 6. Mint / freeze authority (Solana RPC).
  if (r.mintInfo) {
    const { mintAuthority, freezeAuthority } = r.mintInfo;
    if (!mintAuthority && !freezeAuthority) {
      award(15, 15);
      flags.push({ level: 'good', title: 'Mint and freeze authorities revoked', detail: 'Nobody can mint more supply or freeze holder accounts — verified onchain via Solana RPC.', evidence: 'mintAuthority = null, freezeAuthority = null (getAccountInfo)' });
    } else {
      award(mintAuthority ? 0 : 7, 15);
      if (mintAuthority) {
        flags.push({ level: 'bad', title: 'Mint authority still live', detail: 'The mint authority can create new supply at any time, diluting holders.', evidence: `mintAuthority = ${mintAuthority.slice(0, 8)}… (Solana RPC)` });
      }
      if (freezeAuthority) {
        flags.push({ level: 'warn', title: 'Freeze authority still live', detail: 'The freeze authority can freeze token accounts, which can trap holders.', evidence: `freezeAuthority = ${freezeAuthority.slice(0, 8)}… (Solana RPC)` });
      }
    }
  }

  // 7. FDV vs market cap (unlock overhang proxy).
  if (r.fdvUsd && r.marketCapUsd && r.fdvUsd > 0) {
    const ratio = r.marketCapUsd / r.fdvUsd;
    if (ratio >= 0.9) {
      award(10, 10);
      flags.push({ level: 'good', title: 'Most supply already circulating', detail: 'Market cap is close to fully-diluted value, so unlock overhang is small.', evidence: `${fmtUsd(r.marketCapUsd)} mcap / ${fmtUsd(r.fdvUsd)} FDV = ${(ratio * 100).toFixed(0)}%` });
    } else if (ratio >= 0.5) {
      award(6, 10);
      flags.push({ level: 'info', title: 'Meaningful uncirculated supply', detail: 'A large share of supply is not yet in the market cap; future unlocks can pressure price.', evidence: `${fmtUsd(r.marketCapUsd)} mcap / ${fmtUsd(r.fdvUsd)} FDV = ${(ratio * 100).toFixed(0)}%` });
    } else {
      award(2, 10);
      flags.push({ level: 'warn', title: 'Most supply not yet circulating', detail: 'Under half the fully-diluted value is in the market cap — heavy potential dilution ahead.', evidence: `${fmtUsd(r.marketCapUsd)} mcap / ${fmtUsd(r.fdvUsd)} FDV = ${(ratio * 100).toFixed(0)}%` });
    }
  }

  // 8. Volatility (7d series).
  const vol = volatilityPct(r.priceSeries);
  if (vol !== null) {
    if (vol < 5) {
      award(10, 10);
      flags.push({ level: 'good', title: 'Calm 7-day price action', detail: 'Daily volatility under 5% over the last week.', evidence: `≈${vol.toFixed(1)}% daily volatility from ${r.priceSeries.length} CoinGecko price points` });
    } else if (vol < 15) {
      award(6, 10);
      flags.push({ level: 'info', title: 'Normal crypto volatility', detail: 'Daily moves in the 5–15% band over the last week.', evidence: `≈${vol.toFixed(1)}% daily volatility from ${r.priceSeries.length} CoinGecko price points` });
    } else {
      award(1, 10);
      flags.push({ level: 'warn', title: 'Extreme volatility', detail: 'Daily volatility above 15% — position size accordingly.', evidence: `≈${vol.toFixed(1)}% daily volatility from ${r.priceSeries.length} CoinGecko price points` });
    }
  }

  // "Why did it move?" — grounded observations only.
  const whyMoved: string[] = [];
  if (r.change24hPct !== null) {
    whyMoved.push(
      `${r.symbol} is ${fmtPct(r.change24hPct)} over 24h (CoinGecko), with ${fmtUsd(r.volume24hUsd)} of 24h volume.`,
    );
  }
  if (topPool) {
    const bits: string[] = [];
    if (topPool.priceChange1h !== null) bits.push(`${fmtPct(topPool.priceChange1h)} in 1h`);
    if (topPool.priceChange6h !== null) bits.push(`${fmtPct(topPool.priceChange6h)} in 6h`);
    if (topPool.priceChange24h !== null) bits.push(`${fmtPct(topPool.priceChange24h)} in 24h`);
    if (bits.length) {
      whyMoved.push(`Deepest pool (${topPool.name} on ${topPool.dex}): ${bits.join(', ')} (GeckoTerminal).`);
    }
    if (topPool.buyers24h != null && topPool.sellers24h != null) {
      whyMoved.push(
        `${topPool.buyers24h.toLocaleString()} unique buyers vs ${topPool.sellers24h.toLocaleString()} unique sellers in that pool over 24h — ${
          topPool.sellers24h > topPool.buyers24h
            ? 'more wallets are exiting than entering'
            : 'more wallets are entering than exiting'
        }.`,
      );
    }
  }
  if (r.priceSeries.length > 24) {
    const first = r.priceSeries[0][1];
    const last = r.priceSeries[r.priceSeries.length - 1][1];
    if (first > 0) {
      whyMoved.push(
        `Over 7 days the price moved ${fmtPct(((last - first) / first) * 100)} (${fmtUsd(first)} → ${fmtUsd(last)}, CoinGecko market chart).`,
      );
    }
  }
  if (whyMoved.length === 0) {
    whyMoved.push('Not enough price data returned to explain recent movement — see warnings.');
  }

  const score = possible > 0 ? Math.round((points / possible) * 100) : null;
  const grade =
    score === null
      ? 'Not enough data'
      : score >= 80
        ? 'Robust'
        : score >= 60
          ? 'Reasonable'
          : score >= 40
            ? 'Fragile'
            : 'High risk';

  return { score, grade, flags, whyMoved, checksRun: flags.length, checksTotal: 8 };
}

export function memoMarkdown(r: TokenReport, a: Assessment): string {
  const lines: string[] = [
    `# ${r.name} (${r.symbol}) — due-diligence memo`,
    '',
    `Generated ${r.fetchedAt} by LongTail Lens. Data: CoinGecko + GeckoTerminal (CoinGecko onchain) + Solana RPC. Not financial advice.`,
    '',
    `- Price: ${fmtUsd(r.priceUsd)} (${fmtPct(r.change24hPct)} 24h)`,
    `- Market cap: ${fmtUsd(r.marketCapUsd)} · FDV: ${fmtUsd(r.fdvUsd)} · 24h volume: ${fmtUsd(r.volume24hUsd)}`,
    `- Onchain reserve: ${fmtUsd(r.totalReserveUsd)} across ${r.pools.length} pools shown`,
    r.mint ? `- Solana mint: \`${r.mint}\`` : '- Solana mint: not listed by CoinGecko',
    `- Lens score: ${a.score ?? '—'}/100 (${a.grade})`,
    '',
    '## Why did it move?',
    ...a.whyMoved.map((w) => `- ${w}`),
    '',
    '## Checks',
    ...a.flags.map((f) => `- [${f.level.toUpperCase()}] **${f.title}** — ${f.detail} _(${f.evidence})_`),
    '',
    '## Sources',
    ...r.sources.map((s) => `- ${s.label}: ${s.url}`),
  ];
  return lines.join('\n');
}
