import { fetchInfostat } from "../../lib/infostat";
import { infostatSource, JOBS, preferNsi, type Job } from "../../lib/nsiFirst";
import { readBackup, readSeries, writeSeries } from "../../lib/store";

/**
 * NSI first, Eurostat as the backup. Runs after the Eurostat adapters, which leave
 * their copy of these series in data/eurostat/, and decides what the site shows:
 *
 *  - NSI, when it answers, agrees with Eurostat where they overlap and is as recent;
 *  - if NSI cannot be read, the last good NSI data, until Eurostat has something newer;
 *  - otherwise Eurostat.
 */
function fallBack(id: string): { changed: boolean; kept: boolean } {
  const backup = readBackup(id), current = readSeries(id);
  if (!backup) return { changed: false, kept: true };
  const fromNsi = current?.source.dataset?.startsWith("Infostat");
  if (fromNsi && current!.observations.at(-1)!.period >= backup.observations.at(-1)!.period) return { changed: false, kept: true };
  return { changed: writeSeries(backup), kept: false };
}

async function runJob(job: Job): Promise<{ changed: string[]; problems: string[] }> {
  const changed: string[] = [], problems: string[] = [];
  const ids = Object.keys(job.series);
  let rows;
  try {
    rows = [];
    for (const t of job.tables) rows.push(await fetchInfostat(t.id, t.keep));
  } catch (e) {
    for (const id of ids) if (fallBack(id).changed) changed.push(id);
    return { changed, problems: [`${(e as Error).message} (${ids.length} series kept as they were or taken from Eurostat)`] };
  }
  const source = infostatSource(job.tables.map((t) => t.id));
  for (const id of ids) {
    try {
      const backup = readBackup(id);
      if (!backup) throw new Error("no Eurostat copy to check against");
      if (writeSeries(preferNsi(job.series[id](...rows), backup, source, job.rule))) changed.push(id);
    } catch (e) {
      // NSI answered, but with something we should not show: do not keep older NSI data either
      const backup = readBackup(id);
      if (backup && writeSeries(backup)) changed.push(id);
      problems.push(`${id}: ${(e as Error).message}`);
    }
  }
  return { changed, problems };
}

export async function run(): Promise<string[]> {
  const queue = [...JOBS];
  const changed: string[] = [], problems: string[] = [];
  // three tables at a time: quick enough, and light on NSI's servers
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let j = queue.shift(); j; j = queue.shift()) {
        const r = await runJob(j);
        changed.push(...r.changed);
        problems.push(...r.problems);
      }
    }),
  );
  if (problems.length) {
    const text = `using Eurostat or earlier data for: ${problems.join("; ")}`;
    // one table lagging is normal and handled; only a total failure is an error
    if (problems.length >= JOBS.length && !changed.length) throw new Error(text);
    console.warn(`  nsi-first: ${text}`);
  }
  return changed;
}
