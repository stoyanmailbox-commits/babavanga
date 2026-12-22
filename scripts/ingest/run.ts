/**
 * Runs every source adapter, then recomputes forecasts for changed series.
 *   npm run ingest            # only what changed upstream
 *   npm run ingest -- --force # re-download everything
 *   npm run ingest -- eurostat-hpi  # only named sources
 */
import fs from "node:fs";
import path from "node:path";
import { saveHttpMeta } from "../lib/http";
import { listSeries } from "../lib/store";
import { bridgeShock, dropSpikes, fillGaps, forecast, type Forecast } from "../../src/lib/forecast";
import { forecastWithIndicators, type Indicator } from "../../src/lib/indicators";
import { blend, driverForecast } from "../../src/lib/drivers";
import type { Model, SeasonOutlook } from "../../src/lib/data";
import { readSeries } from "../lib/store";
import { sources } from "./sources";
import type { Series } from "../../src/lib/series";

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));

/**
 * The series a model sees: likely source errors dropped, short gaps filled,
 * one-off shocks bridged. Display always uses the data as published.
 */
/** Data whose latest period ended long ago (18 months; 30 for yearly data): a "forecast" would land in the past. */
function isStale(period: string, now = new Date()): boolean {
  const y = Number(period.slice(0, 4));
  const q = /-Q(\d)/.exec(period);
  const m = /^\d{4}-(\d{2})$/.exec(period);
  const endMonth = q ? Number(q[1]) * 3 : m ? Number(m[1]) : 12;
  const monthsAgo = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - endMonth);
  // yearly figures routinely arrive a year or more after the year ends
  return monthsAgo > (q || m ? 18 : 30);
}

function modelSeries(s: Series) {
  // ratios only mean something for levels; rates (%, pp) can sit near zero
  const spikes = s.kind === "rate" ? { obs: s.observations, dropped: [] as string[] } : dropSpikes(s.observations, s.freq, 3, s.shock);
  const gapFree = fillGaps(spikes.obs, s.freq);
  const shock = s.shock ? bridgeShock(gapFree.obs, s.freq, s.shock.from, s.shock.to) : { obs: gapFree.obs, bridged: 0 };
  return { series: shock.obs, filled: gapFree.filled - spikes.dropped.length, bridged: shock.bridged, dropped: spikes.dropped };
}

async function main() {
  const changed: string[] = [];
  const failures: string[] = [];
  for (const src of sources) {
    if (only.length && !only.includes(src.id)) continue;
    const t0 = Date.now();
    try {
      const ids = await src.run();
      changed.push(...ids);
      console.log(`✓ ${src.id}: ${ids.length ? ids.length + " series updated" : "no change"} (${Date.now() - t0} ms)`);
    } catch (e) {
      failures.push(src.id);
      console.error(`✗ ${src.id}: ${(e as Error).message}`);
    }
  }
  saveHttpMeta();

  // Seasonal totals to summarise from forecast paths (e.g. the summer tourist season).
  const SEASONS: Record<string, { months: number[] }> = {
    "tour-nights": { months: [6, 7, 8, 9] },
    "tour-nights-foreign": { months: [6, 7, 8, 9] },
  };

  // Forecasts: recompute for every series (cheap, deterministic) so method changes apply everywhere.
  const out: Record<string, Forecast | null> = {};
  // Every national monthly or quarterly series is a candidate input to every other forecast.
  const pool: Indicator[] = listSeries()
    .filter((s) => s.freq !== "A" && !s.projection && !s.unlisted && !s.noIndicator && !s.dims)
    .map((s) => ({ id: s.id, freq: s.freq, rate: s.kind === "rate", obs: modelSeries(s).series }));
  for (const s of listSeries()) {
    // models need an unbroken series: fill short gaps (never stored or shown)
    const { series, filled, bridged, dropped } = modelSeries(s);
    if (dropped.length && !s.noForecast) console.warn(`  ${s.id}: ignoring likely source error(s) for modelling: ${dropped.join(", ")}`);
    const n = series.length;
    const minLen = s.freq === "M" ? 36 : s.freq === "Q" ? 16 : 10;
    const years = s.forecastYears ?? 1;
    // need enough history for the horizon plus a backtest
    const ok =
      !s.projection &&
      !s.noForecast &&
      !isStale(s.observations.at(-1)!.period) &&
      n >= Math.max(minLen, years * 3 + 10) &&
      series.at(-1)!.period === s.observations.at(-1)!.period;
    const keepPaths = SEASONS[s.id] !== undefined;
    const fc = !ok ? null : years === 1 ? forecastWithIndicators({ id: s.id, obs: series, freq: s.freq }, pool, { keepPaths }) : forecast(series, s.freq, { horizonYears: years, keepPaths });
    if (fc && filled) fc.method += `; ${filled} missing period(s) estimated for modelling`;
    if (fc && dropped.length) {
      fc.method += `; ${dropped.join(", ")} ignored as likely source error`;
      fc.ignored = dropped;
    }
    if (fc && bridged) fc.method += `; ${s.shock!.from}–${s.shock!.to} shock bridged for modelling`;
    out[s.id] = fc;
  }

  // Season outlook: next season's total, from the same simulated paths as the monthly forecast.
  const insights: Record<string, SeasonOutlook> = {};
  for (const [id, { months }] of Object.entries(SEASONS)) {
    const fc = out[id];
    const raw = readSeries(id);
    if (!fc?.samples || !raw) continue;
    const { series: hist } = modelSeries(raw);
    const val = new Map(hist.map((o) => [o.period, o.value]));
    const mm = (y: number) => months.map((m) => `${y}-${String(m).padStart(2, "0")}`);
    const lastObs = hist.at(-1)!.period;
    const lastFc = fc.points.at(-1)!.period;
    // complete observed seasons (all months published and plausible, not estimated)
    const bad = new Set(modelSeries(raw).dropped);
    const pub = new Set(raw.observations.map((o) => o.period).filter((p) => !bad.has(p)));
    const years = [...new Set(hist.map((o) => Number(o.period.slice(0, 4))))];
    const totals = years.filter((y) => mm(y).every((p) => pub.has(p))).map((y) => ({ year: y, total: mm(y).reduce((a, p) => a + val.get(p)!, 0) }));
    const target = years.at(-1)! + (mm(years.at(-1)!).every((p) => p <= lastObs) ? 1 : 0);
    const tp = mm(target);
    if (!tp.every((p) => p <= lastFc) || !totals.length) continue;
    const idx = new Map(fc.points.map((pt, k) => [pt.period, k]));
    const sums = fc.samples.map((path) => tp.reduce((a, p) => a + (val.get(p) ?? path[idx.get(p)!]), 0)).sort((a, b) => a - b);
    const q = (x: number) => sums[Math.min(sums.length - 1, Math.floor(x * sums.length))];
    const rec = totals.reduce((a, b) => (b.total > a.total ? b : a));
    const prev = totals.find((t) => t.year === target - 1) ?? totals.at(-1)!;
    insights[id] = {
      year: target,
      months,
      p10: q(0.1),
      p50: q(0.5),
      p90: q(0.9),
      last: prev.total,
      lastYear: prev.year,
      record: rec.total,
      recordYear: rec.year,
      probRecord: sums.filter((v) => v > rec.total).length / sums.length,
      probAboveLast: sums.filter((v) => v > prev.total).length / sums.length,
      history: totals,
    };
  }

  // Driver model for house prices: blend with the trend model, weighted by backtest accuracy.
  const models: Record<string, Model> = {};
  const obs = (id: string) => readSeries(id)?.observations ?? [];
  for (const id of ["hpi-total", "hpi-new", "hpi-existing"]) {
    const price = obs(id);
    if (!price.length) continue;
    const drv = driverForecast(
      { price, cpi: obs("hicp-total"), credit: obs("mortgage-new-volume"), rate: obs("mortgage-rate"), permits: obs("building-permits-index"), wages: obs("labour-cost") },
      { keepPaths: true },
    );
    if (!drv) {
      console.warn(`driver model unavailable for ${id}`);
      continue;
    }
    const trend = forecastWithIndicators({ id, obs: price, freq: "Q" }, pool, { keepPaths: true });
    const ind = trend.indicators;
    const base = price.at(-1)!.value;
    const b = blend(trend, drv, base);
    const { samples: _d, ...drvOut } = drv;
    void _d;
    models[id] = { ...drvOut, weightDriver: b.weightDriver, trendBacktest: trend.backtest, blendProbs: b.probs,
      trendChangePct: trend.medianChangePct,
      // final forecast in today's money: deflate the blended band by expected inflation
      blendRealPct: (["p10", "p50", "p90"] as const).reduce(
        (o, q) => ({ ...o, [q]: ((b.points.at(-1)![q] / base) / (1 + drv.inflationPct / 100) - 1) * 100 }),
        {} as { p10: number; p50: number; p90: number },
      ),
    };
    out[id] = {
      method: `blend: driver model ${Math.round(b.weightDriver * 100)}% + trend ${Math.round((1 - b.weightDriver) * 100)}%`,
      horizon: b.points.length,
      ...(ind ? { indicators: { ...ind, weight: ind.weight * (1 - b.weightDriver), effect: ind.effect * (1 - b.weightDriver), top: ind.top.map((t) => ({ ...t, effect: t.effect * (1 - b.weightDriver) })) } } : {}),
      points: b.points,
      probUp: b.probUp,
      medianChangePct: (b.points.at(-1)!.p50 / base - 1) * 100,
      backtest: (drv.backtest?.mape ?? 99) < (trend.backtest?.mape ?? 99) ? drv.backtest : trend.backtest,
    };
  }

  const round = (_: string, v: unknown) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);
  const write = (file: string, data: unknown) => {
    const f = path.join("data", file);
    const next = JSON.stringify(data, round, 1) + "\n";
    if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== next) fs.writeFileSync(f, next);
  };
  for (const f of Object.values(out)) if (f) delete f.samples;
  write("forecasts.json", out);
  write("models.json", models);
  write("insights.json", insights);

  console.log(`\n${changed.length} series changed; ${failures.length} source(s) failed${failures.length ? ": " + failures.join(", ") : ""}.`);
  // A single flaky source should not block others, but fail the job if everything failed.
  if (failures.length && failures.length === sources.filter((s) => !only.length || only.includes(s.id)).length) process.exit(1);
}

main();
