import { FORCE } from "../../lib/http";
import { readSeries, writeSeries } from "../../lib/store";
import type { Series } from "../../../src/lib/series";
import { BSI, get, MIR, src } from "./ecb";
import { l, MEUR } from "./topics";

/**
 * What households keep in banks and what they borrow (BNB, via the ECB). Monthly.
 *
 * Two traps in the source:
 * - rates are split by currency until December 2025. Consumer loans were nearly all in lev, so the
 *   lev rate is followed until then and the euro rate after it (9.43% → 9.05% at the seam). The euro
 *   rate alone would jump from 4.5% to 9% overnight. No lev rate is published for term deposits.
 * - in January 2020 savings accounts moved into "overnight" (9.3 → 15.2 billion), so it starts there.
 *
 * Forecasts: consumer loans beat "no change" by some 70%. So did total deposits, but their model
 * reads the rush of cash into banks before the euro (+6.1% in December 2025 alone) as a trend and
 * expects +15%, while the pace since January 2026 is about 6% a year: left out until that year
 * is behind us. Term deposits (4%) and the interest rates (worse than "no change") did not pass.
 */
type Part = { url: string; from?: string; to?: string };
type Job = Pick<Series, "id" | "title" | "unit" | "notes" | "decimals" | "kind" | "noForecast"> & { parts: Part[] };
const RATE = l("% годишно", "% a year");
/** values only, without the attributes: a far smaller answer */
const SMALL = "&detail=dataonly";
const EURO = "2026-01", LEV = "2025-12";

const JOBS: Job[] = [
  { id: "sav-deposits", title: l("Спестявания в банките", "Savings in banks"), unit: MEUR, decimals: 0, noForecast: true, notes: l("Всички влогове на домакинствата, в левове и валута, превърнати в евро.", "All household deposits, in lev and foreign currency, converted to euro."), parts: [{ url: `${BSI}M.BG.N.A.L20.A.1.U2.2250.Z01.E` }] },
  { id: "sav-overnight", title: l("Пари по сметки без срок", "Money in accounts without a term"), unit: MEUR, decimals: 0, noForecast: true, notes: l("Разплащателни и спестовни сметки, от които може да се тегли по всяко време. Редът започва от 2020 г., когато спестовните сметки са прехвърлени тук.", "Current and savings accounts that can be drawn on at any time. The series starts in 2020, when savings accounts were moved here."), parts: [{ url: `${BSI}M.BG.N.A.L21.A.1.U2.2250.Z01.E`, from: "2020-01" }] },
  { id: "sav-term", title: l("Срочни депозити", "Term deposits"), unit: MEUR, decimals: 0, noForecast: true, notes: l("Със срок до две години.", "With a term of up to two years."), parts: [{ url: `${BSI}M.BG.N.A.L22.L.1.U2.2250.Z01.E` }] },
  { id: "sav-overnight-rate", title: l("Лихва по сметки без срок", "Interest on accounts without a term"), unit: RATE, decimals: 2, kind: "rate", noForecast: true, parts: [{ url: `${MIR}M.BG.B.L21.A.R.A.2250.BGN.N`, to: LEV }, { url: `${MIR}M.BG.B.L21.A.R.A.2250.EUR.N`, from: EURO }] },
  { id: "sav-term-rate", title: l("Лихва по нови срочни депозити", "Interest on new term deposits"), unit: RATE, decimals: 2, kind: "rate", noForecast: true, notes: l("До 2025 г. само депозитите в евро: за левовите няма публикуван ред.", "Until 2025, euro deposits only: no series is published for lev ones."), parts: [{ url: `${MIR}M.BG.B.L22.A.R.A.2250.EUR.N` }] },
  { id: "sav-consumer-loans", title: l("Потребителски кредити", "Consumer loans"), unit: MEUR, decimals: 0, notes: l("Колко дължат домакинствата по потребителски кредити към края на месеца.", "What households owe on consumer loans at the end of the month."), parts: [{ url: `${BSI}M.BG.N.A.A21.A.1.U2.2250.Z01.E` }] },
  { id: "sav-consumer-rate", title: l("Лихва по нови потребителски кредити", "Interest on new consumer loans"), unit: RATE, decimals: 2, kind: "rate", noForecast: true, notes: l("До 2025 г. кредитите в левове, след това в евро.", "Loans in lev until 2025, in euro after that."), parts: [{ url: `${MIR}M.BG.B.A2B.A.R.A.2250.BGN.N`, to: LEV }, { url: `${MIR}M.BG.B.A2B.A.R.A.2250.EUR.N`, from: EURO }] },
];

export async function run(): Promise<string[]> {
  const changed: string[] = [];
  const errors: string[] = [];
  const queue = [...JOBS];
  // two at a time: the server stalls when asked for more
  await Promise.all([0, 1].map(async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        const { parts, ...meta } = job;
        const first: (Map<string, number> | null)[] = [];
        for (const p of parts) first.push(await get(p.url, FORCE || !readSeries(job.id), SMALL));
        if (first.every((x) => !x)) continue;
        const observations: Series["observations"] = [];
        for (const [i, p] of parts.entries()) {
          const data = first[i] ?? (await get(p.url, true, SMALL))!;
          for (const [period, value] of data) if ((!p.from || period >= p.from) && (!p.to || period <= p.to)) observations.push({ period, value });
        }
        const keys = parts.map((p) => p.url);
        const source = { ...src(keys), url: `https://data.ecb.europa.eu/data/datasets/${keys[0].includes("/BSI/") ? "BSI" : "MIR"}` };
        if (writeSeries({ ...meta, freq: "M", group: "savings", noIndicator: true, source, fetchedAt: new Date().toISOString(), observations })) changed.push(job.id);
      } catch (e) {
        errors.push(`${job.id}: ${(e as Error).message}`);
      }
    }
  }));
  if (errors.length) throw new Error(errors.join("; ") + (changed.length ? ` (updated: ${changed.join(", ")})` : ""));
  return changed;
}
