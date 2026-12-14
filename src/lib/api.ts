/**
 * Data layer.
 *
 * CoinGecko (market data) + GeckoTerminal (onchain DEX data) are both part of
 * the CoinGecko API family. Every call works keyless against the public
 * endpoints (shared IP rate limits); if VITE_COINGECKO_API_KEY is set, the
 * CoinGecko calls send it as a Demo key for higher limits. Solana mint facts
 * come straight from a public Solana JSON-RPC endpoint.
 *
 * Nothing here fabricates data: a failed call returns null and the UI shows
 * an honest "unavailable" state for that section.
 */

const CG_BASE = 'https://api.coingecko.com/api/v3';
const GT_BASE = 'https://api.geckoterminal.com/api/v2';
const RPC_URL =
  (import.meta.env.VITE_SOLANA_RPC_URL as string | undefined) ||
  'https://api.mainnet-beta.solana.com';
const CG_KEY = import.meta.env.VITE_COINGECKO_API_KEY as string | undefined;

export interface SourceRef {
  label: string;
  url: string;
}

export interface Pool {
  address: string;
  name: string;
  dex: string;
  reserveUsd: number | null;
  volume24hUsd: number | null;
  priceChange24h: number | null;
  priceChange1h: number | null;
  priceChange6h: number | null;
  buys24h: number | null;
  sells24h: number | null;
  buyers24h: number | null;
  sellers24h: number | null;
  createdAt: string | null;
}

export interface TokenReport {
  query: string;
  mint: string | null;
  coinId: string | null;
  name: string;
  symbol: string;
  image: string | null;
  priceUsd: number | null;
  change24hPct: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number | null;
  totalReserveUsd: number | null;
  pools: Pool[];
  priceSeries: Array<[number, number]>; // [timestamp ms, price usd] — 7d
  mintInfo: {
    decimals: number | null;
    supplyUi: number | null;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    ownerProgram: string | null;
    slot: number | null;
  } | null;
  sources: SourceRef[];
  warnings: string[];
  fetchedAt: string;
}

const cache = new Map<string, { at: number; data: unknown }>();
const CACHE_MS = 60_000;

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  const res = await fetch(url, { headers: { accept: 'application/json', ...headers } });
  if (res.status === 429) {
    throw new Error(
      'Rate limited by the data provider (keyless public limits are shared). Wait a minute, or add a free CoinGecko Demo key via VITE_COINGECKO_API_KEY.',
    );
  }
  if (!res.ok) throw new Error(`Request failed (${res.status}) for ${new URL(url).pathname}`);
  const data: unknown = await res.json();
  cache.set(url, { at: Date.now(), data });
  return data;
}

function cgHeaders(): Record<string, string> {
  return CG_KEY ? { 'x-cg-demo-api-key': CG_KEY } : {};
}

function num(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isFinite(n) ? n : null;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
export const looksLikeMint = (s: string) => BASE58.test(s.trim());

async function solanaRpc(method: string, params: unknown[], attempt = 0): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25_000);
  try {
    const res = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Solana RPC ${res.status}`);
    const body = (await res.json()) as { result?: unknown; error?: { message?: string } };
    if (body.error) throw new Error(body.error.message || 'Solana RPC error');
    return body.result;
  } catch (e) {
    // Public RPC endpoints are slow/throttled; one retry rescues most checks.
    if (attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      return solanaRpc(method, params, 1);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchMintInfo(mint: string): Promise<TokenReport['mintInfo']> {
  const result = await solanaRpc('getAccountInfo', [mint, { encoding: 'jsonParsed' }]);
  if (!isRecord(result) || !isRecord(result.value)) return null;
  const value = result.value;
  const data = isRecord(value.data) ? value.data : null;
  const parsed = data && isRecord(data.parsed) ? data.parsed : null;
  const info = parsed && isRecord(parsed.info) ? parsed.info : null;
  const supplyRaw = info ? num(info.supply) : null;
  const decimals = info ? num(info.decimals) : null;
  return {
    decimals,
    supplyUi:
      supplyRaw !== null && decimals !== null ? supplyRaw / 10 ** decimals : null,
    mintAuthority: info && typeof info.mintAuthority === 'string' ? info.mintAuthority : null,
    freezeAuthority:
      info && typeof info.freezeAuthority === 'string' ? info.freezeAuthority : null,
    ownerProgram: typeof value.owner === 'string' ? value.owner : null,
    slot:
      isRecord(result.context) && typeof result.context.slot === 'number'
        ? result.context.slot
        : null,
  };
}

function parsePool(raw: unknown): Pool | null {
  if (!isRecord(raw) || !isRecord(raw.attributes)) return null;
  const a = raw.attributes;
  const rel = isRecord(raw.relationships) ? raw.relationships : {};
  const dexRel = isRecord(rel.dex) && isRecord(rel.dex.data) ? rel.dex.data : null;
  const pc = isRecord(a.price_change_percentage) ? a.price_change_percentage : {};
  const vol = isRecord(a.volume_usd) ? a.volume_usd : {};
  const tx = isRecord(a.transactions) && isRecord(a.transactions.h24) ? a.transactions.h24 : {};
  return {
    address: typeof a.address === 'string' ? a.address : '',
    name: typeof a.name === 'string' ? a.name : 'Pool',
    dex: dexRel && typeof dexRel.id === 'string' ? dexRel.id : 'unknown DEX',
    reserveUsd: num(a.reserve_in_usd),
    volume24hUsd: num(vol.h24),
    priceChange24h: num(pc.h24),
    priceChange1h: num(pc.h1),
    priceChange6h: num(pc.h6),
    buys24h: num(tx.buys),
    sells24h: num(tx.sells),
    buyers24h: num(tx.buyers),
    sellers24h: num(tx.sellers),
    createdAt: typeof a.pool_created_at === 'string' ? a.pool_created_at : null,
  };
}

/** Resolve a CoinGecko coin id to its Solana mint + headline market data. */
async function resolveCoinId(id: string) {
  const url = `${CG_BASE}/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`;
  const data = await getJson(url, cgHeaders());
  if (!isRecord(data)) throw new Error('Coin not found on CoinGecko.');
  const platforms = isRecord(data.platforms) ? data.platforms : {};
  const mint = typeof platforms.solana === 'string' && platforms.solana ? platforms.solana : null;
  const md = isRecord(data.market_data) ? data.market_data : {};
  const pick = (o: unknown) => (isRecord(o) ? num(o.usd) : null);
  return {
    mint,
    name: typeof data.name === 'string' ? data.name : id,
    symbol: typeof data.symbol === 'string' ? data.symbol.toUpperCase() : id.toUpperCase(),
    image:
      isRecord(data.image) && typeof data.image.large === 'string' ? data.image.large : null,
    priceUsd: pick(md.current_price),
    change24hPct: num(md.price_change_percentage_24h),
    marketCapUsd: pick(md.market_cap),
    fdvUsd: pick(md.fully_diluted_valuation),
    volume24hUsd: pick(md.total_volume),
    sourceUrl: url,
  };
}

export async function fetchReport(rawQuery: string): Promise<TokenReport> {
  const query = rawQuery.trim();
  if (!query) throw new Error('Enter a Solana mint address or a CoinGecko coin id.');
  const warnings: string[] = [];
  const sources: SourceRef[] = [];

  let mint: string | null = looksLikeMint(query) ? query : null;
  let coinId: string | null = mint ? null : query.toLowerCase();
  let name = query;
  let symbol = '';
  let image: string | null = null;
  let priceUsd: number | null = null;
  let change24hPct: number | null = null;
  let marketCapUsd: number | null = null;
  let fdvUsd: number | null = null;
  let volume24hUsd: number | null = null;
  let totalReserveUsd: number | null = null;

  // 1) CoinGecko id → mint + market data (when the user typed an id).
  if (coinId) {
    const coin = await resolveCoinId(coinId);
    mint = coin.mint;
    name = coin.name;
    symbol = coin.symbol;
    image = coin.image;
    priceUsd = coin.priceUsd;
    change24hPct = coin.change24hPct;
    marketCapUsd = coin.marketCapUsd;
    fdvUsd = coin.fdvUsd;
    volume24hUsd = coin.volume24hUsd;
    sources.push({ label: `CoinGecko /coins/${coinId}`, url: coin.sourceUrl });
    if (!mint) {
      warnings.push(
        'CoinGecko lists no Solana contract for this coin, so onchain pool and mint checks are unavailable. Try pasting the Solana mint address directly.',
      );
    }
  }

  // 2) GeckoTerminal onchain token + pools (CoinGecko's onchain DEX API).
  let pools: Pool[] = [];
  if (mint) {
    const tokenUrl = `${GT_BASE}/networks/solana/tokens/${mint}`;
    try {
      const data = await getJson(tokenUrl);
      sources.push({ label: 'GeckoTerminal token (CoinGecko onchain)', url: tokenUrl });
      if (isRecord(data) && isRecord(data.data) && isRecord(data.data.attributes)) {
        const a = data.data.attributes;
        if (typeof a.name === 'string' && a.name) name = a.name;
        if (typeof a.symbol === 'string' && a.symbol) symbol = a.symbol.toUpperCase();
        if (typeof a.image_url === 'string') image = a.image_url;
        priceUsd = priceUsd ?? num(a.price_usd);
        marketCapUsd = marketCapUsd ?? num(a.market_cap_usd);
        fdvUsd = fdvUsd ?? num(a.fdv_usd);
        totalReserveUsd = num(a.total_reserve_in_usd);
        const vol = isRecord(a.volume_usd) ? a.volume_usd : {};
        volume24hUsd = volume24hUsd ?? num(vol.h24);
        if (typeof a.coingecko_coin_id === 'string' && a.coingecko_coin_id) {
          coinId = a.coingecko_coin_id;
        }
      }
    } catch (e) {
      warnings.push(`Onchain token lookup failed: ${(e as Error).message}`);
    }

    const poolsUrl = `${GT_BASE}/networks/solana/tokens/${mint}/pools?page=1`;
    try {
      const data = await getJson(poolsUrl);
      sources.push({ label: 'GeckoTerminal pools (CoinGecko onchain)', url: poolsUrl });
      if (isRecord(data) && Array.isArray(data.data)) {
        pools = data.data
          .map(parsePool)
          .filter((p): p is Pool => p !== null)
          .sort((x, y) => (y.reserveUsd ?? 0) - (x.reserveUsd ?? 0))
          .slice(0, 8);
      }
      if (pools.length === 0) {
        warnings.push('No DEX pools found for this mint on GeckoTerminal.');
      }
    } catch (e) {
      warnings.push(`Pool lookup failed: ${(e as Error).message}`);
    }
  }

  // 3) CoinGecko 7-day price series (when we know the coin id).
  let priceSeries: Array<[number, number]> = [];
  if (coinId) {
    const chartUrl = `${CG_BASE}/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=7`;
    try {
      const data = await getJson(chartUrl, cgHeaders());
      sources.push({ label: `CoinGecko /coins/${coinId}/market_chart`, url: chartUrl });
      if (isRecord(data) && Array.isArray(data.prices)) {
        priceSeries = data.prices.filter(
          (p): p is [number, number] =>
            Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number',
        );
      }
    } catch (e) {
      warnings.push(`Price history unavailable: ${(e as Error).message}`);
    }
    if (change24hPct === null) {
      const priceUrl = `${CG_BASE}/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true`;
      try {
        const data = await getJson(priceUrl, cgHeaders());
        sources.push({ label: 'CoinGecko /simple/price', url: priceUrl });
        if (isRecord(data) && isRecord(data[coinId])) {
          const c = data[coinId] as Record<string, unknown>;
          priceUsd = priceUsd ?? num(c.usd);
          change24hPct = num(c.usd_24h_change);
          marketCapUsd = marketCapUsd ?? num(c.usd_market_cap);
          volume24hUsd = volume24hUsd ?? num(c.usd_24h_vol);
        }
      } catch {
        /* headline price already covered above; stay quiet */
      }
    }
  } else if (mint) {
    warnings.push(
      'This mint has no CoinGecko coin id, so there is no 7-day market chart — pool data below is the onchain picture.',
    );
  }

  // 4) Solana RPC mint verification (authorities, decimals, supply).
  let mintInfo: TokenReport['mintInfo'] = null;
  if (mint) {
    try {
      mintInfo = await fetchMintInfo(mint);
      sources.push({
        label: 'Solana RPC getAccountInfo (mint)',
        url: `https://solscan.io/token/${mint}`,
      });
      if (!mintInfo) warnings.push('Solana RPC returned no mint account for this address.');
    } catch (e) {
      warnings.push(`Solana RPC mint check failed: ${(e as Error).message}`);
    }
  }

  if (!symbol) symbol = name.toUpperCase().slice(0, 10);

  return {
    query,
    mint,
    coinId,
    name,
    symbol,
    image,
    priceUsd,
    change24hPct,
    marketCapUsd,
    fdvUsd,
    volume24hUsd,
    totalReserveUsd,
    pools,
    priceSeries,
    mintInfo,
    sources,
    warnings,
    fetchedAt: new Date().toISOString(),
  };
}

export const PRESETS: Array<{ label: string; query: string }> = [
  { label: 'BONK', query: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { label: 'JUP', query: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  { label: 'WIF', query: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
  { label: 'POPCAT', query: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr' },
  { label: 'solana (id)', query: 'solana' },
];
