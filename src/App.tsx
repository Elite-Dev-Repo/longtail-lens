import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchReport, PRESETS, type TokenReport } from './lib/api';
import { assess, fmtPct, fmtUsd, memoMarkdown, type Assessment } from './lib/risk';

function Sparkline({ series }: { series: Array<[number, number]> }) {
  const { path, area, min, max, up } = useMemo(() => {
    const w = 720;
    const h = 180;
    const prices = series.map((p) => p[1]);
    const lo = Math.min(...prices);
    const hi = Math.max(...prices);
    const span = hi - lo || 1;
    const pts = series.map((p, i) => {
      const x = (i / (series.length - 1)) * w;
      const y = h - 12 - ((p[1] - lo) / span) * (h - 24);
      return [x, y] as const;
    });
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    return {
      path: line,
      area: `${line} L${w},${h} L0,${h} Z`,
      min: lo,
      max: hi,
      up: prices[prices.length - 1] >= prices[0],
    };
  }, [series]);
  const color = up ? '#2fbf71' : '#e5484d';
  return (
    <figure className="chart">
      <svg viewBox="0 0 720 180" role="img" aria-label="7 day price chart" preserveAspectRatio="none">
        <path d={area} fill={color} opacity="0.14" />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" />
      </svg>
      <figcaption>
        7-day price · low {fmtUsd(min)} · high {fmtUsd(max)} · source: CoinGecko market chart
      </figcaption>
    </figure>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {sub ? <span className="stat-sub">{sub}</span> : null}
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState(PRESETS[0].query);
  const [report, setReport] = useState<TokenReport | null>(null);
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const runId = useRef(0);

  const run = useCallback(async (q: string) => {
    const id = ++runId.current;
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const r = await fetchReport(q);
      if (runId.current !== id) return;
      setReport(r);
      setAssessment(assess(r));
    } catch (e) {
      if (runId.current !== id) return;
      setError((e as Error).message);
      setReport(null);
      setAssessment(null);
    } finally {
      if (runId.current === id) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void run(PRESETS[0].query);
  }, [run]);

  const maxReserve = Math.max(1, ...(report?.pools.map((p) => p.reserveUsd ?? 0) ?? [1]));

  return (
    <div className="page">
      <header className="hero">
        <div className="brand">🔭 LongTail Lens</div>
        <h1>Due diligence for long-tail Solana tokens, with receipts.</h1>
        <p>
          Paste a Solana mint address or a CoinGecko coin id. Lens pulls live market data from
          CoinGecko, onchain pool data from GeckoTerminal (CoinGecko's onchain API), and mint
          facts straight from Solana RPC — then writes a sourced risk memo where every figure
          links to the data behind it. No invented numbers, ever.
        </p>
        <form
          className="search"
          onSubmit={(e) => {
            e.preventDefault();
            void run(query);
          }}
        >
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Solana mint address or CoinGecko id (e.g. bonk)"
            aria-label="Solana mint address or CoinGecko coin id"
            spellCheck={false}
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Checking…' : 'Run checks'}
          </button>
        </form>
        <div className="presets">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setQuery(p.query);
                void run(p.query);
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      {error ? (
        <section className="card error-card" role="alert">
          <h2>Couldn't build that report</h2>
          <p>{error}</p>
          <p className="muted">
            Check the mint address / coin id, or wait a minute if the keyless rate limit was hit.
          </p>
        </section>
      ) : null}

      {loading && !report ? <section className="card">Fetching live data…</section> : null}

      {report && assessment ? (
        <main>
          <section className="card head-card">
            <div className="token-head">
              {report.image ? <img src={report.image} alt="" width={48} height={48} /> : null}
              <div>
                <h2>
                  {report.name} <span className="symbol">{report.symbol}</span>
                </h2>
                <p className="muted mono">
                  {report.mint ? `mint ${report.mint}` : 'no Solana mint listed'}
                  {report.coinId ? ` · coingecko id ${report.coinId}` : ''}
                </p>
                <p className="muted">Fetched {new Date(report.fetchedAt).toLocaleString()}</p>
              </div>
              <div className={`score score-${assessment.grade.replace(/\s/g, '-').toLowerCase()}`}>
                <span className="score-num">{assessment.score ?? '—'}</span>
                <span className="score-grade">{assessment.grade}</span>
                <span className="score-sub">
                  {assessment.checksRun} checks with data
                </span>
              </div>
            </div>
            <div className="stats">
              <Stat label="Price" value={fmtUsd(report.priceUsd)} sub={`${fmtPct(report.change24hPct)} 24h`} />
              <Stat label="Market cap" value={fmtUsd(report.marketCapUsd)} sub={`FDV ${fmtUsd(report.fdvUsd)}`} />
              <Stat label="24h volume" value={fmtUsd(report.volume24hUsd)} sub="CoinGecko / GeckoTerminal" />
              <Stat label="Onchain reserve" value={fmtUsd(report.totalReserveUsd)} sub={`${report.pools.length} pools shown`} />
              <Stat
                label="Mint authority"
                value={report.mintInfo ? (report.mintInfo.mintAuthority ? 'LIVE ⚠' : 'Revoked ✓') : '—'}
                sub={report.mintInfo ? `freeze: ${report.mintInfo.freezeAuthority ? 'live ⚠' : 'revoked ✓'}` : 'RPC unavailable'}
              />
              <Stat
                label="Supply (onchain)"
                value={
                  report.mintInfo?.supplyUi != null
                    ? report.mintInfo.supplyUi.toLocaleString('en-US', { maximumFractionDigits: 0 })
                    : '—'
                }
                sub={report.mintInfo?.decimals != null ? `${report.mintInfo.decimals} decimals · Solana RPC` : undefined}
              />
            </div>
            {report.priceSeries.length > 2 ? <Sparkline series={report.priceSeries} /> : null}
          </section>

          <section className="card">
            <h3>Why did it move?</h3>
            <ul className="why">
              {assessment.whyMoved.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h3>Risk checks — every claim carries its figure</h3>
            <div className="flags">
              {assessment.flags.map((f, i) => (
                <article key={i} className={`flag flag-${f.level}`}>
                  <h4>
                    <span className="flag-dot" aria-hidden />
                    {f.title}
                  </h4>
                  <p>{f.detail}</p>
                  <p className="evidence">{f.evidence}</p>
                </article>
              ))}
              {assessment.flags.length === 0 ? (
                <p className="muted">No checks had enough data to run. See warnings below.</p>
              ) : null}
            </div>
          </section>

          <section className="card">
            <h3>Deepest pools (GeckoTerminal onchain data)</h3>
            {report.pools.length === 0 ? (
              <p className="muted">No pools returned for this mint.</p>
            ) : (
              <table className="pools">
                <thead>
                  <tr>
                    <th>Pool</th>
                    <th>DEX</th>
                    <th>Reserve</th>
                    <th>24h volume</th>
                    <th>24h Δ</th>
                    <th>Buys / sells 24h</th>
                  </tr>
                </thead>
                <tbody>
                  {report.pools.map((p) => (
                    <tr key={p.address}>
                      <td>
                        {p.name}
                        <span className="bar" style={{ width: `${Math.max(2, ((p.reserveUsd ?? 0) / maxReserve) * 100)}%` }} />
                      </td>
                      <td>{p.dex}</td>
                      <td>{fmtUsd(p.reserveUsd)}</td>
                      <td>{fmtUsd(p.volume24hUsd)}</td>
                      <td className={(p.priceChange24h ?? 0) >= 0 ? 'up' : 'down'}>{fmtPct(p.priceChange24h)}</td>
                      <td>
                        {p.buys24h?.toLocaleString() ?? '—'} / {p.sells24h?.toLocaleString() ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          {report.warnings.length ? (
            <section className="card warn-card">
              <h3>Data gaps (shown, not hidden)</h3>
              <ul>
                {report.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="card">
            <h3>Sources &amp; export</h3>
            <ul className="sources">
              {report.sources.map((s, i) => (
                <li key={i}>
                  <a href={s.url} target="_blank" rel="noreferrer">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="copy"
              onClick={async () => {
                await navigator.clipboard.writeText(memoMarkdown(report, assessment));
                setCopied(true);
              }}
            >
              {copied ? 'Memo copied ✓' : 'Copy memo as Markdown'}
            </button>
          </section>
        </main>
      ) : null}

      <footer>
        <p>
          Market &amp; onchain data by{' '}
          <a href="https://www.coingecko.com" target="_blank" rel="noreferrer">
            CoinGecko
          </a>{' '}
          and{' '}
          <a href="https://www.geckoterminal.com" target="_blank" rel="noreferrer">
            GeckoTerminal
          </a>{' '}
          · Mint verification via Solana RPC · Not financial advice. Built for the Long Tail:
          CoinGecko API Hackathon on Solana.
        </p>
      </footer>
    </div>
  );
}
