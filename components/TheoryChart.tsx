import type { Chart, Day, Row } from "@/lib/market-theories";

const num = (v: number, unit: "%" | "pts"): string => `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(unit === "%" ? 1 : 2)}${unit === "%" ? "%" : ""}`;

/** Draws a chart twice, at desktop width and at phone width, so its text stays readable on both. The stylesheet shows one. */
function Fit({ draw }: { draw: (w: number, tight: boolean) => JSX.Element }): JSX.Element {
  return <><div className="full">{draw(880, false)}</div><div className="tight">{draw(360, true)}</div></>;
}

/** How sure, as five dots. The scoring comes from the test's own rule. */
export function Sure({ step, label }: { step: number; label: string }): JSX.Element {
  return (
    <div className="sure" role="img" aria-label={`How sure: ${label}, ${step + 1} of 5`}>
      <span aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i <= step ? "on" : undefined} />)}</span>
      {label}
    </div>
  );
}

/** Estimates as dots with their likely range, on one shared scale. */
function Ranges({ rows, unit, caption }: { rows: Row[]; unit: "%" | "pts"; caption: string }): JSX.Element {
  const max = Math.max(...rows.flatMap(([, r]) => [Math.abs(r.lo), Math.abs(r.hi)])) * 1.06;
  const at = (v: number): string => `${50 + (v / max) * 50}%`;
  return (
    <figure className="ranges">
      <ul>
        {rows.map(([name, r, role]) => (
          <li key={name} className={`${role}-row`}>
            <span>{name}</span>
            <div aria-hidden="true"><em /><s style={{ left: at(r.lo), width: `${((r.hi - r.lo) / max) * 50}%` }} /><i style={{ left: at(r.pct) }} /></div>
            <b>{num(r.pct, unit)}</b>
          </li>
        ))}
      </ul>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Share of stocks near a round price, day by day. A second series is drawn open, in slate. */
function Days({ rows, second, names, caption, label }: { rows: Day[]; second?: Day[]; names: string[]; caption: string; label: string }): JSX.Element {
  const H = 300, L = 54, B = 34, T = 22, all = [...rows, ...(second ?? [])];
  const lo = Math.floor(2 * Math.min(...all.map((d) => d.mean - 1.96 * d.se))) / 2, hi = Math.ceil(2 * Math.max(...all.map((d) => d.mean + 1.96 * d.se))) / 2;
  const y = (v: number): number => T + ((hi - v) / (hi - lo)) * (H - T - B), x = (i: number, W: number): number => L + ((i + 0.5) / rows.length) * (W - L);
  const lines = Array.from({ length: Math.round((hi - lo) * 2) + 1 }, (_, i) => lo + i / 2).filter((v) => v % 1 === 0 || hi - lo < 2);
  const series: [Day[], boolean][] = [[rows, false], [second ?? [], true]];
  return (
    <figure className="days">
      <Fit draw={(W, tight) => <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {lines.map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} className={v === 10 ? "ten" : undefined} /><text x={L - 12} y={y(v) + 4} textAnchor="end">{v.toFixed(1)}%</text></g>)}
        {series.map(([set, open]) => set.map((d, i) => {
          const px = x(i, W) + (second ? (open ? 1 : -1) * (tight ? 8 : 14) : 0), expiry = d.k === "0" || d.k === "E";
          return <g key={`${open}${d.k}`} className={open ? "other" : expiry || second ? "strong" : undefined}><line x1={px} x2={px} y1={y(d.mean - 1.96 * d.se)} y2={y(d.mean + 1.96 * d.se)} className="r" /><circle cx={px} cy={y(d.mean)} r={expiry ? 6.5 : 4} /></g>;
        }))}
        {names.map((n, i) => n && <text key={n} x={x(i, W)} y={H - 6} textAnchor="middle">{n}</text>)}
      </svg>} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** The estimate as data is added, with its likely range. */
function Track({ rows, unit, caption }: { rows: { d: string; pct: number; lo: number; hi: number }[]; unit: "%" | "pts"; caption: string }): JSX.Element {
  const H = 280, L = 62, B = 30, T = 12, max = Math.max(...rows.flatMap((r) => [Math.abs(r.lo), Math.abs(r.hi)])) * 1.04;
  const t0 = Date.parse(rows[0].d), t1 = Date.parse(rows[rows.length - 1].d);
  const x = (d: string, W: number): number => L + ((Date.parse(d) - t0) / (t1 - t0)) * (W - L), y = (v: number): number => T + ((max - v) / (2 * max)) * (H - T - B);
  const line = (k: "pct" | "lo" | "hi", W: number, set = rows): string => set.map((r) => `${x(r.d, W).toFixed(1)},${y(r[k]).toFixed(1)}`).join("L");
  const years = Array.from({ length: 12 }, (_, i) => String(Number(rows[0].d.slice(0, 4)) + i)).filter((yr) => Date.parse(`${yr}-01-01`) > t0 - 12e8 && Date.parse(`${yr}-03-01`) < t1);
  const tick = unit === "%" ? Math.floor(max) : Math.floor(max * 2) / 2;
  const last = rows[rows.length - 1];
  return (
    <figure className="days track">
      <Fit draw={(W, tight) => <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`The estimate over time. First ${num(rows[0].pct, unit)}, latest ${num(last.pct, unit)}.`}>
        {[tick, 0, -tick].map((v) => <g key={v}><line x1={L} x2={W} y1={y(v)} y2={y(v)} className={v === 0 ? "ten" : undefined} /><text x={L - 12} y={y(v) + 4} textAnchor="end">{v === 0 ? "0" : num(v, unit)}</text></g>)}
        <path className="band" d={`M${line("hi", W)}L${line("lo", W, [...rows].reverse())}Z`} />
        <path className="mid" d={`M${line("pct", W)}`} />
        <g className="strong"><circle cx={x(last.d, W)} cy={y(last.pct)} r={5} /></g>
        {years.filter((_, i) => i % (tight ? Math.ceil(years.length / 5) : 1) === 0).map((yr) => <text key={yr} x={Math.max(x(`${yr}-01-01`, W), L)} y={H - 6}>{yr}</text>)}
      </svg>} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** Where the real result falls among the fakes. */
function Hist({ counts, max, mark, unit, caption }: { counts: number[]; max: number; mark: number; unit: "%" | "pts"; caption: string }): JSX.Element {
  const H = 230, B = 30, T = 26, most = Math.max(...counts), left = mark < 0 ? mark / max < -0.55 : mark / max < 0.55;
  return (
    <figure className="days hist">
      <Fit draw={(W) => { const w = W / counts.length, at = ((mark + max) / (2 * max)) * W; return <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Fake results pile up around zero. The real one is ${num(mark, unit)}.`}>
        {counts.map((c, i) => c > 0 && <rect key={i} x={i * w + w * 0.07} width={w * 0.86} y={H - B - (c / most) * (H - B - T)} height={(c / most) * (H - B - T)} />)}
        <line x1={0} x2={W} y1={H - B} y2={H - B} className="ten" />
        <line x1={at} x2={at} y1={4} y2={H - B} className="mark" />
        <text x={at + (left ? 10 : -10)} y={16} textAnchor={left ? "start" : "end"} className="real">{num(mark, unit)}</text>
        <text x={W / 2} y={H - 6} textAnchor="middle">0</text>
      </svg>; }} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default function TheoryChart({ chart }: { chart: Chart }): JSX.Element {
  switch (chart.kind) {
    case "ranges": return <Ranges {...chart} />;
    case "days": return <Days {...chart} />;
    case "track": return <Track {...chart} />;
    case "hist": return <Hist {...chart} />;
  }
}
