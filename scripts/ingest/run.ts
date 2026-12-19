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
import { forecast } from "../../src/lib/forecast";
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
  const out: Record<string, ReturnType<typeof forecast> | null> = {};
  for (const s of listSeries()) {
    const n = s.observations.length;
    const minLen = s.freq === "M" ? 36 : s.freq === "Q" ? 16 : 10;
    out[s.id] = n >= minLen ? forecast(s.observations, s.freq) : null;
  }
  const f = path.join("data", "forecasts.json");
  const next = JSON.stringify(out, (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v), 1) + "\n";
  if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== next) fs.writeFileSync(f, next);

  console.log(`\n${changed.length} series changed; ${failures.length} source(s) failed${failures.length ? ": " + failures.join(", ") : ""}.`);
  // A single flaky source should not block others, but fail the job if everything failed.
  if (failures.length && failures.length === sources.filter((s) => !only.length || only.includes(s.id)).length) process.exit(1);
}

main();
