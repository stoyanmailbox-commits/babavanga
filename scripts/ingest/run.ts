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
import { forecast, type Forecast } from "../../src/lib/forecast";
import { blend, driverForecast } from "../../src/lib/drivers";
import type { Model } from "../../src/lib/data";
import { readSeries } from "../lib/store";
import { sources } from "./sources";

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));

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

  // Forecasts: recompute for every series (cheap, deterministic) so method changes apply everywhere.
  const out: Record<string, Forecast | null> = {};
  for (const s of listSeries()) {
    const n = s.observations.length;
    const minLen = s.freq === "M" ? 36 : s.freq === "Q" ? 16 : 10;
    const years = s.forecastYears ?? 1;
    // need enough history for the horizon plus a backtest
    const ok = !s.projection && n >= Math.max(minLen, years * 3 + 10);
    out[s.id] = ok ? forecast(s.observations, s.freq, { horizonYears: years }) : null;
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
    const trend = forecast(price, "Q", { keepPaths: true });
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

  console.log(`\n${changed.length} series changed; ${failures.length} source(s) failed${failures.length ? ": " + failures.join(", ") : ""}.`);
  // A single flaky source should not block others, but fail the job if everything failed.
  if (failures.length && failures.length === sources.filter((s) => !only.length || only.includes(s.id)).length) process.exit(1);
}

main();
