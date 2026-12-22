import { fetchInfostat, type InfostatRecord } from "../../lib/infostat";
import { writeSeries } from "../../lib/store";
import type { Series } from "../../../src/lib/series";
import { infostatSource } from "./infostat";
import { l } from "./topics";

/**
 * Culture from NSI Infostat: visits to cinemas, theatres, museums and concerts, books and newspapers. Yearly.
 * Series start where the years become consecutive (2006 or 2007); the odd earlier years are dropped.
 *
 * Forecasts: only the number of newspapers beat "no change" (55% smaller misses, 9 tests). Newspaper copies
 * passed (16%), but with a likely range of 66 to 123 million. Visits collapsed in 2020; with those years bridged,
 * museums, cinemas and theatres did no better than "no change", and concerts (22%) had a range of 0.5 to 1.1 million.
 * Books did worse.
 */
type Job = Pick<Series, "id" | "title" | "unit" | "notes" | "noForecast"> & { pick: (d: Record<string, string>) => boolean; since: string };
const VISITS = l("посещения за годината", "visits in the year");
const COPIES = l("хил. броя за годината", "thousand copies in the year");
const COUNTRY = "BG Total for the country";
const NO = { noForecast: true };

const JOBS: Record<number, Job[]> = {
  428: [{ id: "cul-cinema", title: l("Посещения в кината", "Cinema visits"), unit: VISITS, since: "2006", ...NO, pick: (d) => d.NUTS === COUNTRY && d.Cinema_Measure === "Admissions" }],
  728: [{ id: "cul-theatre", title: l("Посещения в театрите", "Theatre visits"), unit: VISITS, since: "2007", ...NO, pick: (d) => d.NUTS === COUNTRY && d.Theatres === "Attendances" }],
  768: [{ id: "cul-museums", title: l("Посещения в музеите", "Museum visits"), unit: VISITS, since: "2007", ...NO, pick: (d) => d.NUTS === COUNTRY && d.Muz_Measure === "Visits" }],
  731: [{ id: "cul-music", title: l("Посещения на концерти и танцови спектакли", "Visits to concerts and dance shows"), unit: VISITS, since: "2007", ...NO, notes: l("Само на професионалните музикални и танцови състави.", "Shows by professional music and dance companies only."), pick: (d) => d.Music_DanceGroups === "Attendances" }],
  1476: [
    { id: "cul-books", title: l("Издадени книги", "Books published"), unit: l("заглавия за годината", "titles in the year"), since: "2006", ...NO, notes: l("Книги и брошури.", "Books and pamphlets."), pick: (d) => d.UDC === "Total" && d.Books_Lang === "Total" && d.Magazines_Titles === "Titles" },
    { id: "cul-books-copies", title: l("Отпечатани книги", "Books printed"), unit: COPIES, since: "2006", ...NO, notes: l("Книги и брошури.", "Books and pamphlets."), pick: (d) => d.UDC === "Total" && d.Books_Lang === "Total" && d.Magazines_Titles === "Circulation" },
  ],
  1469: [
    { id: "cul-papers", title: l("Вестници", "Newspapers"), unit: l("различни вестника", "different newspapers"), since: "2005", pick: (d) => d.Newspapers_Periodicity === "Total" && d.Collections === "Titles" },
    { id: "cul-papers-copies", title: l("Отпечатани вестници", "Newspapers printed"), unit: COPIES, since: "2005", ...NO, pick: (d) => d.Newspapers_Periodicity === "Total" && d.Collections === "Annual circulation" },
  ],
};

/** One value per year, in order, with no year missing: anything else means the table changed. */
export function yearly(rows: InfostatRecord[], pick: Job["pick"], since: string) {
  const obs = rows.filter((r) => pick(r.dims) && r.dims.periods >= since).map((r) => ({ period: r.dims.periods, value: r.value })).sort((a, b) => a.period.localeCompare(b.period));
  if (obs.length < 10) throw new Error(`only ${obs.length} years`);
  obs.forEach((o, i) => {
    if (+o.period !== +since + i) throw new Error(`expected ${+since + i}, found ${o.period}`);
  });
  return obs;
}

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  const queue = Object.entries(JOBS);
  await Promise.all([0, 1, 2].map(async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [id, jobs] = next;
      try {
        const rows = await fetchInfostat(+id);
        for (const { pick, since, ...meta } of jobs) {
          const observations = yearly(rows, pick, since);
          if (writeSeries({ ...meta, freq: "A", decimals: 0, group: "culture", noIndicator: true, source: infostatSource(+id), fetchedAt: new Date().toISOString(), observations })) changed.push(meta.id);
        }
      } catch (e) {
        errors.push(`${id}: ${(e as Error).message}`);
      }
    }
  }));
  if (errors.length) throw new Error(errors.join("; ") + (changed.length ? ` (updated: ${changed.join(", ")})` : ""));
  return changed;
}
