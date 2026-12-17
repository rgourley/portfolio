"use client";

import { useEffect, useRef, useState } from "react";

export type TheoryKind = "ring" | "tape" | "pile" | "week";

interface SceneData {
  tape: { path: [number, number][]; cells: [number, number, number][]; step: number; expected: number };
  ring: { frames: number[][] };
  pile: { ordinary: number[]; expiry: number[] };
  week: { weekly: number[][]; other: number[][] };
}
interface Frame { ctx: CanvasRenderingContext2D; w: number; h: number; ink: string; clay: string; slate: string; sage: string }
type Draw = (f: Frame, t: number) => string;

const TAU = Math.PI * 2;
let shared: Promise<SceneData> | null = null;
function load(): Promise<SceneData> {
  shared ??= fetch("/data/market-theories.json").then((r) => {
    if (!r.ok) { shared = null; throw new Error(`market-theories.json returned ${r.status}`); }
    return r.json() as Promise<SceneData>;
  });
  return shared;
}

/** A fixed pseudo-random number from 0 to 1 for a dot, so every visit draws the same picture. */
const rnd = (n: number): number => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** The short way around the $5 circle, in cents. */
const between = (a: number, b: number, f: number): number => (a + ((((b - a + 750) % 500) - 250) * f) + 500) % 500;
const near = (cents: number): boolean => cents <= 25 || cents >= 475;
const ease = (f: number): number => f * f * (3 - 2 * f);
const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const clock = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;

/** Stocks on a tilted ring, seen from the round-price side. The front of the ring is a multiple of $5. Each streak is a stock's own last hour. */
function ring(d: SceneData): Draw {
  const rows = d.ring.frames, steps = rows[0].length - 1;
  return ({ ctx, w, h, ink, sage }, t) => {
    const at = clamp(t) * steps, wide = w > 760, R = wide ? w * 0.262 : w * 0.37, cx = wide ? w * 0.655 : w * 0.5, cy = wide ? h * 0.48 : h * 0.27;
    ctx.fillStyle = ink;
    let on = 0;
    rows.forEach((row, n) => {
      const r = R * (0.4 + 0.64 * Math.pow(rnd(n), 0.8)), lift = (rnd(n + 9000) - 0.5) * 14;
      for (let k = 0; k < 12; k++) {
        const s = Math.max(0, at - k * 0.13), i = Math.min(Math.floor(s), steps), c = between(row[i], row[Math.min(i + 1, steps)], s - i);
        const a = (c / 500) * TAU + Math.PI / 2, deep = Math.sin(a), hit = near(c);
        if (k === 0 && hit) on++;
        ctx.fillStyle = hit ? sage : ink;
        const size = (hit ? 2.9 : 1.7) * (0.86 + 0.3 * deep) * (k ? 0.6 : 1);
        ctx.globalAlpha = (hit ? 1 : 0.74 + 0.14 * deep) * (k ? 0.55 - k * 0.04 : 1);
        ctx.fillRect(cx + Math.cos(a) * r * 1.22, cy + deep * r * 0.62 + lift, size, size);
      }
    });
    ctx.globalAlpha = 1;
    return `${((100 * on) / rows.length).toFixed(1)}% within 25¢ of a round price\n${clock(580 + clamp(t) * 380)}`;
  };
}

/** One SPY day. Dots fill in by strike as same-day options trade, then the last half hour runs against what the day predicted. */
function tape(d: SceneData): Draw {
  const { path, cells, step, expected } = d.tape, top = 1.06, most = Math.max(...cells.map((c) => c[2]));
  const dots = cells.flatMap(([k, m, v], c) => Array.from({ length: Math.round(64 * (v / most)) + 1 }, (_, i) => ({ m: m + rnd(c * 31 + i) * 10, y: k + (rnd(c * 57 + i + 5) - 0.5) * step, s: 0.9 + 1.3 * rnd(c * 13 + i + 2) })));
  return ({ ctx, w, h, ink, clay, slate }, t) => {
    const cut = w * 0.74, x = (m: number): number => (m <= 930 ? ((m - 570) / 360) * cut : cut + ((m - 930) / 30) * (w - cut)), y = (v: number): number => ((top - v) / (2 * top)) * h;
    const now = t < 0.7 ? 570 + (t / 0.7) * 360 : 930 + clamp((t - 0.7) / 0.3) * 30;
    ctx.fillStyle = slate;
    ctx.globalAlpha = 0.62;
    for (const q of dots) if (q.m <= now) ctx.fillRect(x(q.m), y(q.y), q.s, q.s);
    ctx.globalAlpha = 1;
    if (now >= 930) {
      ctx.strokeStyle = slate; ctx.lineWidth = 1.2; ctx.setLineDash([2, 5]);
      for (const side of [1, -1]) { ctx.beginPath(); for (let i = 0; i <= 30; i++) ctx.lineTo(x(930 + i), y(side * expected * Math.sqrt(i / 30))); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    ctx.lineWidth = 1.6; ctx.lineJoin = "round";
    const stroke = (from: number, to: number, color: string): void => {
      ctx.beginPath(); ctx.strokeStyle = color;
      for (const [m, v] of path) if (m >= from && m < to) ctx.lineTo(x(Math.min(m + 1, 960)), y(v));
      ctx.stroke();
    };
    stroke(570, Math.min(now, 930) + 0.01, ink);
    if (now > 930) { ctx.lineWidth = 2.2; stroke(929, now, clay); }
    return now < 930 ? `SPY, ${clock(now)}\ndots are same-day options trading` : `SPY, ${clock(now)}\nbetween the dashes is what the day predicted`;
  };
}

/** Four thousand dots stacked by distance from a round price. It moves between ordinary days and expiry days. */
function pile(d: SceneData): Draw {
  const TOTAL = 4000, WIDE = 2, count = (s: number[]): number[] => s.map((v) => (v / 100) * TOTAL), a = count(d.pile.ordinary), b = count(d.pile.expiry);
  return ({ ctx, w, h, ink, clay }, t) => {
    const f = ease(clamp((t - 0.28) / 0.3)), col = w / 50, gap = Math.min(col / (WIDE + 0.7), h / 56), dot = Math.max(1.3, gap * 0.46), base = h - 8;
    ctx.fillStyle = ink;
    for (let c = 0; c < 50; c++) {
      const n = a[c] + (b[c] - a[c]) * f, mid = c === 25;
      ctx.fillStyle = mid ? clay : ink;
      for (let i = 0; i < Math.ceil(n); i++) {
        const row = Math.floor(i / WIDE), fresh = i >= a[c];
        ctx.globalAlpha = (mid ? 1 : 0.34) * (i + 1 > n ? n - i : 1);
        ctx.fillRect(c * col + (col - WIDE * gap) / 2 + (i % WIDE) * gap, base - (row + 1) * gap - (fresh ? (1 - f) * 60 : 0), dot, dot);
      }
    }
    ctx.globalAlpha = 1;
    return f < 0.5 ? "ordinary days\ncenter is a round price, edges are $2.50 away" : "monthly expiry days\ncenter is a round price, edges are $2.50 away";
  };
}

/** Every stock through one week. Height is the distance to the nearest round price. Ink and clay dots have weekly options, slate dots do not. */
function week(d: SceneData): Draw {
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday, expiry"];
  const all = [...d.week.other.map((r) => ({ r, w: false })), ...d.week.weekly.map((r) => ({ r, w: true }))], total = d.week.weekly.length;
  return ({ ctx, w, h, ink, clay, slate }, t) => {
    const at = clamp(t) * 4, col = w / 5, y = (c: number): number => h / 2 - ((c > 250 ? c - 500 : c) / 250) * (h / 2 - 6);
    ctx.fillStyle = clay; ctx.globalAlpha = 0.5;
    for (const c of [25, 475]) ctx.fillRect(0, y(c), w, 1);
    let on = 0;
    all.forEach(({ r, w: weekly }, n) => {
      for (let k = 0; k < (weekly ? 9 : 4); k++) {
        const s = Math.max(0, at - k * 0.035), i = Math.min(Math.floor(s), 4), f = ease(s - i), c = between(r[i], r[Math.min(i + 1, 4)], f);
        if (k === 0 && weekly && near(c)) on++;
        ctx.fillStyle = !weekly ? slate : near(c) ? clay : ink;
        ctx.globalAlpha = (weekly ? 0.95 : 0.34) * (k ? 0.4 - k * 0.035 : 1);
        const size = (weekly ? (near(c) ? 3.4 : 2.4) : 1.5) * (k ? 0.7 : 1);
        ctx.fillRect(col * (Math.min(i + f, 4) + 0.04 + 0.92 * rnd(n)), y(c), size, size);
      }
    });
    ctx.globalAlpha = 1;
    return `stocks with weekly options, ${names[Math.round(at)]}\n${((100 * on) / total).toFixed(1)}% of them between the lines`;
  };
}

const SCENES: Record<TheoryKind, { make: (d: SceneData) => Draw; run: number; hold: number }> = {
  ring: { make: ring, run: 18000, hold: 5000 },
  tape: { make: tape, run: 11000, hold: 4000 },
  pile: { make: pile, run: 9000, hold: 1500 },
  week: { make: week, run: 12000, hold: 4000 },
};

interface TheorySceneProps { kind: TheoryKind; label: string; className?: string }

/** A dot scene drawn from real results. It loads near the viewport, stops off screen, and shows its last frame when the reader prefers less motion. */
export default function TheoryScene({ kind, label, className = "" }: TheorySceneProps): JSX.Element {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), tag = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const el = box.current, cv = canvas.current, ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const { make, run, hold } = SCENES[kind], still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let draw: Draw | null = null, dead = false, seen = false, raf = 0, t = 0, prev = 0, ink = "", clay = "", slate = "", sage = "";
    const paint = (): void => {
      if (!draw) return;
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const text = draw({ ctx, w, h, ink, clay, slate, sage }, still ? 1 : t / run);
      if (tag.current && tag.current.textContent !== text) tag.current.textContent = text;
    };
    const tick = (now: number): void => {
      raf = 0;
      if (dead || !seen) return;
      t = (t + Math.min(now - prev, 100)) % (run + hold); prev = now;
      paint(); raf = requestAnimationFrame(tick);
    };
    const color = (): void => { const css = getComputedStyle(document.documentElement), get = (n: string): string => css.getPropertyValue(n).trim(); ink = get("--ink"); clay = get("--clay"); slate = get("--slate"); sage = get("--sage"); paint(); };
    const wake = (): void => { if (draw && seen && !still && !raf) { prev = performance.now(); raf = requestAnimationFrame(tick); } };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !draw) load().then((d) => { if (!dead) { draw = make(d); color(); wake(); } }, () => setFailed(true));
      wake();
    }, { rootMargin: "30% 0px" });
    io.observe(el);
    const mode = new MutationObserver(color), size = new ResizeObserver(paint);
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
    size.observe(cv);
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); mode.disconnect(); size.disconnect(); };
  }, [kind]);
  return (
    <div ref={box} className={`theory ${className}`} role="img" aria-label={label}>
      <canvas ref={canvas} />
      <span ref={tag} className="tlabel" aria-hidden="true">{failed ? "The scene did not load." : ""}</span>
    </div>
  );
}
