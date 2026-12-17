/* Market Theories: the words and numbers the index, the three test pages and their agent views share. Numbers come from market-theories.json. */
import data from "@/lib/market-theories.json";

export interface Estimate { pct: number; lo: number; hi: number; p: number; n: number }
export interface Day { k: string; mean: number; se: number }
export type Role = "test" | "other";
export type Row = [name: string, estimate: Estimate, role: Role];
export type Chart =
  | { kind: "ranges"; rows: Row[]; unit: "%" | "pts"; caption: string }
  | { kind: "days"; rows: Day[]; second?: Day[]; names: string[]; caption: string; label: string }
  | { kind: "track"; rows: { d: string; pct: number; lo: number; hi: number }[]; unit: "%" | "pts"; caption: string }
  | { kind: "hist"; counts: number[]; max: number; mark: number; unit: "%" | "pts"; caption: string };
export interface Finding { title: string; body: string; chart: Chart }
export interface Check { q: string; a: string; why: string }
export interface Theory {
  slug: "same-day-options" | "monthly-expiry" | "weekly-expiry";
  scene: "tape" | "pile" | "week";
  sceneLabel: string;
  question: string;
  /** the search title and description, in the words people search with */
  seoTitle: string;
  seoDescription: string;
  answer: string;
  short: string;
  step: number;
  sure: string;
  size: string;
  idea: string;
  test: string;
  result: string;
  checks: Check[];
  main: Finding;
  findings: Finding[];
  next: string[];
  method: [string, string][];
  needs: string;
}

export const BASE = "/projects/market-theories";
export const DESCRIPTION = "Popular trading theories, tested on years of US market data with each test written down first: options pinning, 0DTE and SPY, weekly expirations.";
export const SEO_TITLE = "Market Theories: Trading Ideas, Tested";
export const TESTED = data.tested;

const { one, two, three } = data;
const minus = (v: number, s: string): string => `${v < 0 ? "−" : "+"}${s}`;
export const pts = (v: number): string => minus(v, Math.abs(v).toFixed(2));
export const pct = (v: number): string => minus(v, `${Math.abs(v).toFixed(1)}%`);
export const pval = (p: number): string => (p < 0.0001 ? "below 0.0001" : p.toFixed(p < 0.1 ? 4 : 2));
const comma = (n: number): string => n.toLocaleString("en-US");
const extra = Math.round((two.stocks * two.disc.pct) / 100);
const AROUND = two.days.map((d) => (d.k === "0" ? "expiry" : ["-9", "-5", "5"].includes(d.k) ? (Number(d.k) > 0 ? `+${d.k}` : d.k.replace("-", "−")) : ""));
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const NEAR = "Extra share of stocks near a round price on expiry day, in percentage points. Lines show the likely range, and the tick is no change.";
const VOL = "Change in SPY volatility when same-day options volume is one standard deviation above normal. Lines show the likely range, and the tick is no change.";

const ASK = {
  main: "Did it pass the mark I set in advance?",
  held: "Did it show up again in data I had set aside?",
  size: "Was it as big as I said it had to be?",
  placebo: "Is it absent where it shouldn't exist?",
  luck: "Is it bigger than random chance produces?",
} as const;
const ALMOST: Record<string, string> = { "Main test": "Almost", "Held-back data": "Weakly", Size: "Partly", Placebos: "Partly", Luck: "Probably" };
const KEYS = [["Main test", ASK.main], ["Held-back data", ASK.held], ["Size", ASK.size], ["Placebos", ASK.placebo], ["Luck", ASK.luck]] as const;
function checks(scores: Record<string, number>, why: [string, string, string, string, string]): Check[] {
  return KEYS.map(([k, q], i) => ({ q, a: scores[k] === 1 ? "Yes" : scores[k] === 0 ? "No" : ALMOST[k], why: why[i] }));
}
const sameVariant = (w: number, band: number, detrend: boolean): Estimate => {
  const r = one.variants.find((v) => v.window === w && v.band === band && v.detrend === detrend);
  if (!r) throw new Error(`market-theories.json has no variant for ${w} minutes, ${band}, ${detrend}`);
  return r;
};
const grid = (rows: { grid: number; width: number; pct: number; lo: number; hi: number; p: number; n: number }[]): Row[] =>
  rows.map((v) => [`$${v.grid}, within ${Math.round(v.width * 100)}¢`, v, v.grid === 5 && v.width === 0.25 ? "test" : "other"]);

const sameDay: Theory = {
  slug: "same-day-options",
  scene: "tape",
  sceneLabel: "One SPY trading day. Dots fill in by strike price as same-day options trade, then the last half hour plays out against the range the day predicted.",
  question: "Do same-day options change how much SPY moves before the close?",
  seoTitle: "Do 0DTE Options Move SPY Before the Close?",
  seoDescription: `I tested ${one.all.n} trading days to see if heavy 0DTE options volume changes SPY's last half hour. It looks about 3% calmer, but the evidence is mixed.`,
  answer: "Can't tell yet.",
  short: "Heavy days looked about 3% calmer, and missed the pass mark by a hair.",
  step: one.meter.step,
  sure: one.meter.label,
  size: `About ${Math.abs(one.disc.pct).toFixed(0)}% calmer`,
  idea: "SPY options that expire the same day, 0DTE in trader shorthand, trade in huge size, and the firms selling them hedge by trading SPY. If enough of that happens near the current price, the last half hour should get calmer, or wilder.",
  test: `Compare SPY's volatility from 15:30 to 16:00 with what the rest of the day predicted. ${one.disc.n} trading days through 2025, with ${one.hold.n} days of 2026 set aside.`,
  result: `Heavy days were about ${Math.abs(one.disc.pct).toFixed(0)}% calmer. The pass mark was a p-value under 0.05 and it came in at ${one.disc.p.toFixed(4)}. The same measure also predicts the next morning, after those options are gone, so hedging probably isn't the reason.`,
  checks: checks(one.meter.checks, [
    `p = ${one.disc.p.toFixed(4)}, needed below 0.05.`,
    `2026 pointed the same way (${pct(one.hold.pct)}), but it could be luck (p = ${pval(one.hold.p)}).`,
    `${Math.abs(one.disc.pct).toFixed(2)}% calmer, needed at least 3%.`,
    `The same measure predicts the next morning (${pct(one.morning.pct)}), when the options have expired.`,
    `${(100 * one.shuffle).toFixed(0)}% of random shuffles did as well. I want under 1%.`,
  ]),
  main: {
    title: "A calmer close, just short of the mark",
    body: `The main test gave ${pct(one.disc.pct)}. The 2026 data ran once and leaned the same way. Pool everything and it looks convincing (p = ${pval(one.all.p)}), but pooling wasn't the plan, so it doesn't count.`,
    chart: { kind: "ranges", unit: "%", caption: VOL, rows: [["Main test, to 2025", one.disc, "test"], ["Held back, 2026", one.hold, "test"], ["All days, after the fact", one.all, "other"]] },
  },
  findings: [
    { title: "It predicts the next morning even better", body: `Expired options need no hedging, so dealers can't explain ${pct(one.morning.pct)} the next morning. Options with a day left show nearly the same link to the close. Whatever this measures, it's broader than same-day hedging.`,
      chart: { kind: "ranges", unit: "%", caption: VOL, rows: [["Last half hour", one.all, "test"], ["Next morning, 09:30 to 10:00", one.morning, "other"], ["Options expiring tomorrow", one.nextDay, "other"]] } },
    { title: "Some of it is SPY sitting still", body: `When SPY parks near one price all day, more volume lands in the strikes I count. Adjust for that and the close effect drops to ${pct(one.flat.pct)}. The next-morning link stays at ${pct(one.flatMorning.pct)}, and I can't explain it. I added this check after seeing the results.`,
      chart: { kind: "ranges", unit: "%", caption: VOL, rows: [["Last half hour", one.all, "test"], ["adjusted", one.flat, "test"], ["Next morning", one.morning, "other"], ["adjusted ", one.flatMorning, "other"]] } },
    { title: "Below zero the whole way, only just clear of it", body: "Each step along the line adds three more weeks of data. It never crosses zero, but the top of the likely range keeps brushing up against it.",
      chart: { kind: "track", unit: "%", rows: one.track, caption: "The estimate as weeks are added, with its likely range." } },
    { title: "Clearest when markets are already jumpy", body: `The most volatile third of days shows ${pct(one.regimes.vol_volatile.pct)}. The ranges overlap, so I wouldn't lean on the difference.`,
      chart: { kind: "ranges", unit: "%", caption: VOL, rows: [["Calm markets", one.regimes.vol_calm, "other"], ["Normal", one.regimes.vol_normal, "other"], ["Volatile", one.regimes.vol_volatile, "test"], ["SPY up over 20 days", one.regimes.spy_up, "other"], ["SPY down over 20 days", one.regimes.spy_down, "other"]] } },
    { title: "It depends how you measure", body: "The last hour shows it, the last ten minutes don't, and dropping the 20-day adjustment makes the half-hour effect vanish. A solid result wouldn't be this picky.",
      chart: { kind: "ranges", unit: "%", caption: VOL, rows: [["As planned", sameVariant(30, 0.005, true), "test"], ["Strikes within 0.25%", sameVariant(30, 0.0025, true), "other"], ["Strikes within 1%", sameVariant(30, 0.01, true), "other"], ["Last 10 minutes", sameVariant(10, 0.005, true), "other"], ["Last 60 minutes", sameVariant(60, 0.005, true), "other"], ["No 20-day adjustment", sameVariant(30, 0.005, false), "other"]] } },
    { title: `Shuffled data gets there 1 time in ${Math.round(1 / one.shuffle)}`, body: "I scrambled the options volume across days 2,000 times. Too many of those fakes look like the real thing.",
      chart: { kind: "hist", unit: "%", ...one.hist, caption: "Results from 2,000 shuffles. The clay line is the real one." } },
  ],
  next: ["The next-morning link is the better lead. It needs its own test on data I haven't touched, like QQQ and IWM.", "SPY gives one data point a day. At this size, new days alone would take about six years to settle it."],
  method: [
    ["Source", "Massive REST API, production. SPY one-minute bars and SPY options 10-minute bars, unadjusted."],
    ["Window", `1 December 2022 to 16 December 2026. Usable days start 30 December 2022, after a 20-day warm-up. ${one.disc.n} main, ${one.hold.n} held back.`],
    ["Options volume", `Contracts expiring that day with strikes within 0.5% of the 15:29 price, traded 09:30 to 15:29, divided by SPY shares traded. Logged, less its last 20 days. One standard deviation is about ${one.volume}% above normal.`],
    ["Volatility", "Square root of summed squared one-minute log returns, 15:30 to 16:00."],
    ["Model", "Least squares with Newey-West errors at 5 lags. Controls for earlier volatility, the prior day and 20 days, SPY volume, weekday, Fed days, monthly expiry and month end."],
    ["Left out", "Nine early-close days."],
    ["Derived", "The six-year figure scales the main test's standard error to 80% power at the size seen here."],
    ["Not in the plan", "The sitting-still check, the market splits and the running estimate."],
  ],
  needs: "Massive Options Advanced for SPY options back to December 2022, plus any paid Stocks plan",
};

const monthly: Theory = {
  slug: "monthly-expiry",
  scene: "pile",
  sceneLabel: "Four thousand dots stacked by distance from a round price. On monthly expiry days the center stack grows by about a fifth.",
  question: "Do stocks get pulled to round prices when monthly options expire?",
  seoTitle: "Options Pinning: Do Stocks Stick to Strikes?",
  seoDescription: `I checked ${two.all.n} monthly options expirations since 2017. On expiry day ${two.days.find((d) => d.k === "0")?.mean.toFixed(1)}% of stocks close next to a round price, against ${two.control.toFixed(1)}% on ordinary days.`,
  answer: "Yes, a little.",
  short: `About ${extra} extra stocks in ${comma(two.stocks)} close next to a round price on expiry day.`,
  step: two.meter.step,
  sure: two.meter.label,
  size: `About ${extra} extra stocks in ${comma(two.stocks)}`,
  idea: "Options have strike prices at round numbers like $50 and $55. On the day they expire, traders hedging them can nudge a stock toward the nearest one and hold it there. Traders call it pinning.",
  test: `On ${two.disc.n} monthly expiries from 2017 to 2023, count how many of about ${comma(two.stocks)} stocks closed within 25¢ of a multiple of $5. Compare with the ordinary days around each one. ${two.hold.n} later expiries were set aside.`,
  result: `${two.event.toFixed(1)}% on expiry day against ${two.control.toFixed(1)}% on ordinary days, which is about what luck gives you. The later expiries agree. Most stocks do nothing unusual, and this doesn't show who causes it.`,
  checks: checks(two.meter.checks, [
    `p ${pval(two.disc.p)}, needed below 0.05.`,
    `2024 onward showed ${pts(two.hold.pct)} points (p = ${pval(two.hold.p)}).`,
    `${pts(two.disc.pct)} points, needed at least +0.50.`,
    `Prices that aren't strikes showed ${pts(two.price.pct)}. Stocks without options showed nothing clear, though few qualify.`,
    "None of 2,000 random tries matched it.",
  ]),
  main: {
    title: "Expiry day stands apart from every day around it",
    body: "The other 14 days hover where luck would put them. The Fridays a week before and a week after don't show the jump either.",
    chart: { kind: "days", rows: two.days, names: AROUND, label: `Share of stocks near a round price on each trading day around expiry. Expiry day is highest at ${two.days.find((d) => d.k === "0")?.mean.toFixed(1)}%.`, caption: `Share of stocks closing within 25¢ of a multiple of $5, by trading days from expiry. Average of ${two.all.n} expiries.` },
  },
  findings: [
    { title: "The years I set aside show it too", body: `${pts(two.disc.pct)} points in the main test, ${pts(two.hold.pct)} in the later expiries. Smaller, still there.`,
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: [["2017 to 2023", two.disc, "test"], ["2024 on, held back", two.hold, "test"], ["All expiries", two.all, "other"]] } },
    { title: "It may be fading", body: `Every year leans positive, but 2025 (${pts(two.years["2025"].pct)}) and 2026 (${pts(two.years["2026"].pct)}) are the weakest. With a dozen expiries a year, that could be noise or the start of something.`,
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: Object.entries(two.years).map(([y, r]): Row => [y, r, Number(y) >= 2025 ? "test" : "other"]) } },
    { title: "No strike, no pull", body: `$51.25 isn't a standard strike, and stocks don't gather there. Only about ${two.plainCount} stocks a month had no options at all, too few to say much.`,
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: [["Multiples of $5", two.all, "test"], ["$1.25 above those", two.price, "other"], ["Stocks with no options", two.plain, "other"]] } },
    { title: "It survives a different ruler", body: "Tighter, looser, every $5 or every $10. All six versions point the same way.",
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: grid(two.variants) } },
    { title: "Busy stocks show it at least as much", body: "If this were a quirk of thinly traded names, the busy ones wouldn't have it. Skipping the big quarterly expiries changes little.",
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: [["Busiest third", two.busy, "test"], ["Quietest third", two.quiet, "other"], ["Without quarterly expiries", two.noQuarter, "other"]] } },
    { title: "Random days never came close", body: "Pick an ordinary day each month, pretend it's expiry, repeat 2,000 times. Nothing lands near the real number.",
      chart: { kind: "hist", unit: "pts", ...two.hist, caption: "Results from 2,000 random picks. The clay line is the real one." } },
    { title: "It settled early", body: "The estimate found its level within a couple of years and has barely moved since.",
      chart: { kind: "track", unit: "pts", rows: two.track, caption: "The estimate as expiries are added, with its likely range." } },
  ],
  next: ["I know it happens and I don't know why. If hedging does it, stocks should be pulled hardest toward the strike with the most contracts. That's the next test.", "It isn't a trading signal. It's about one extra stock in 140, and nothing here says which one."],
  method: [
    ["Source", "Massive REST API, production. Daily closes for all US stocks and the options contract list. Unadjusted, because strikes are."],
    ["Window", `${two.all.n} monthly expiries, January 2017 to November 2026. ${two.disc.n} main, ${two.hold.n} held back. Nine trading days before each one and five after.`],
    ["Expiry day", "Third Friday of the month, or the last trading day before it when the market is closed."],
    ["Stocks", "US common stocks, active and delisted, that closed between $25 and $200 and traded at least $10 million ten trading days before expiry, with options at the start of that year."],
    ["Ordinary days", "The other days in the window, except the two that are a week away, when weekly options expire."],
    ["Statistics", "One number per expiry, then a two-sided t-test. Ranges are 95% intervals."],
    ["Left out", "Stocks that stopped trading inside a window, for that month."],
    ["Derived", "Extra stocks is the effect times the average number of stocks. One in 140 is 1 divided by the effect."],
    ["Earlier work", "Ni, Pearson and Poteshman reported the same pull in the Journal of Financial Economics in 2005."],
  ],
  needs: "Massive Stocks Advanced and Options Advanced, for history back to January 2017",
};

const weekly: Theory = {
  slug: "weekly-expiry",
  scene: "week",
  sceneLabel: "Stocks drifting through one week from Monday to Friday. Height is the distance to the nearest round price. Blue dots are stocks without weekly options.",
  question: "Do weekly options pull stocks to round prices?",
  seoTitle: "Do Weekly Options Pin Stocks to Strikes?",
  seoDescription: `I tested ${three.all.n} weekly options expirations since 2017. Weekly Fridays barely move stocks toward round prices. Monthly expirations clearly do.`,
  answer: "Not that I can see.",
  short: "Weekly Fridays barely move the number. The same stocks jump on monthly ones.",
  step: three.meter.step,
  sure: three.meter.label,
  size: "Too small to tell from luck",
  idea: "Plenty of stocks now have options that expire every Friday. If expiry is what pulls a stock to a round price, those Fridays should pull too.",
  test: `Take ${three.disc.n} weekly expiries from 2017 to 2023 and the ${three.stocks} or so stocks a week that had weekly options. Compare Friday with Monday to Thursday. ${three.hold.n} later weeks were set aside.`,
  result: `${three.event.toFixed(1)}% on Friday against ${three.control.toFixed(1)}% the rest of the week, a gap luck produces easily. The very same stocks move ${pts(three.monthly.pct)} points on monthly expiry days.`,
  checks: checks(three.meter.checks, [
    `p = ${pval(three.disc.p)}, needed below 0.05.`,
    `2024 onward leaned the same way (${pts(three.hold.pct)}), well within luck (p = ${pval(three.hold.p)}).`,
    `${pts(three.disc.pct)} points, needed at least +0.30.`,
    `Stocks without weekly options showed ${pts(three.other.pct)} on the same Fridays.`,
    `${(100 * three.shuffle).toFixed(0)}% of random tries did as well. I want under 1%.`,
  ]),
  main: {
    title: "Monthly Fridays jump. Weekly ones shrug.",
    body: `Same stocks, same method. The monthly date moves them ${pts(three.monthly.pct)} points. The weekly one moves them ${pts(three.all.pct)}.`,
    chart: { kind: "days", rows: three.monthlyDays, second: three.weekly, names: WEEK, label: "Share of stocks near a round price by weekday. Monthly expiry Fridays jump to about 11%. Weekly expiry Fridays stay near 10%.", caption: "Share of stocks closing within 25¢ of a multiple of $5. Clay dots are monthly expiry weeks, open blue dots are weekly ones." },
  },
  findings: [
    { title: "The later years say the same", body: `With ${three.all.n} weeks of data, a pull as strong as the monthly one would be hard to miss.`,
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: [["2017 to 2023", three.disc, "test"], ["2024 on, held back", three.hold, "test"], ["Monthly, same stocks", three.monthly, "other"]] } },
    { title: "Maybe I looked at the wrong prices", body: `Weekly options often have a strike at every dollar. Near whole dollars, stocks with weeklies show ${pts(three.dollar.all.pct)} points and stocks without them show ${pts(three.dollarOther.all.pct)}. I found this by poking around afterward, so it needs its own test before I believe it.`,
      chart: { kind: "ranges", unit: "pts", caption: "Extra share of stocks within 10¢ of a whole dollar on Friday, in percentage points.", rows: [["Weeklies, to 2023", three.dollar.disc, "test"], ["Weeklies, 2024 on", three.dollar.hold, "test"], ["No weeklies, to 2023", three.dollarOther.disc, "other"], ["No weeklies, 2024 on", three.dollarOther.hold, "other"]] } },
    { title: "Other stocks ignore these Fridays", body: `About ${comma(Math.round(three.otherCount / 10) * 10)} stocks a week had options but no weeklies, and they don't move at all. Calling Wednesday the expiry day finds nothing either.`,
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: [["With weekly options", three.all, "test"], ["Without them", three.other, "other"], ["Wednesday instead", three.wednesday, "other"]] } },
    { title: "No year stands out", body: "Eight of ten lean positive. Any one of them could be luck.",
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: Object.entries(three.years).map(([y, r]): Row => [y, r, "other"]) } },
    { title: "A different ruler doesn't save it", body: "One version scrapes past the usual bar for $5 and $10. Try this many and you expect that. The whole-dollar row is the lead above.",
      chart: { kind: "ranges", unit: "pts", caption: NEAR, rows: grid(three.variants) } },
    { title: `Random days do as well 1 time in ${Math.round(1 / three.shuffle)}`, body: "For the monthly test, none of 2,000 tries came close.",
      chart: { kind: "hist", unit: "pts", ...three.hist, caption: "Results from 2,000 random picks. The clay line is the real one." } },
    { title: "Close to zero since the start", body: "It fell to zero in the first couple of years and has hovered just above it since.",
      chart: { kind: "track", unit: "pts", rows: three.track, caption: "The estimate as weekly expiries are added, with its likely range." } },
  ],
  next: ["Test whole dollars properly, on prices this one left out, like stocks under $25.", "Work out why the monthly date pulls and the weekly one doesn't. My guess is size: far more contracts expire on the monthly date."],
  method: [
    ["Source", "Massive REST API, production. Daily closes for all US stocks and the options contract list. Unadjusted."],
    ["Window", `${three.all.n} weekly expiries, 6 January 2017 to 11 December 2026. ${three.disc.n} main, ${three.hold.n} held back.`],
    ["Expiry day", "Every Friday except the third of the month, or the last trading day before it when the market is closed."],
    ["Stocks", "US common stocks, active and delisted, that closed between $25 and $200 and traded at least $10 million on the previous expiry day, with weekly options that year."],
    ["Weekly options", "Checked once a year in early January, so a stock that gains or loses them midyear sits in the wrong group until the next check."],
    ["Statistics", "One number per week, then a two-sided t-test. Ranges are 95% intervals."],
    ["Known limits", "A few large stocks gained Monday and Wednesday expiries late in the sample, which would shrink the effect. This test shares trading days with the monthly one."],
    ["Not in the plan", "Comparing whole-dollar results between the two groups, and the running estimate."],
  ],
  needs: "Massive Stocks Advanced and Options Advanced, for history back to December 2016",
};

export const THEORIES: Theory[] = [sameDay, monthly, weekly];
export const theoryPath = (t: Theory): string => `${BASE}/${t.slug}`;

/** A test as markdown for agents. */
export function theoryMarkdown(t: Theory): string {
  return [
    `- question: ${t.question}`, `- answer: ${t.answer}`, `- how sure: ${t.sure.toLowerCase()}, ${t.step + 1} of 5`, `- how big: ${t.size}`, `- tested: ${TESTED}`,
    "", "## Summary", "", t.idea, "", t.test, "", t.result,
    "", "## Checks", "", ...t.checks.map((c) => `- ${c.q} ${c.a}. ${c.why}`),
    "", "## Findings", "", ...[t.main, ...t.findings].map((f) => `- ${f.title}: ${f.body}`),
    "", "## Method", "", ...t.method.map(([k, v]) => `- ${k}: ${v}`),
    "", "Not investment advice.",
  ].join("\n");
}
