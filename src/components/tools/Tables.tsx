// The calculators' common answers written out, so they can be read without entering anything.
import { fmt, fmtPct, formatPeriod, periodWords } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { BUILD_MONTH, net, type Payroll } from "@/lib/pay";
import { FIXED_UNTIL, plan, required, toMonth, type Sex } from "@/lib/retire";
import { taxes } from "@/lib/tax";
import type { YearRow } from "@/lib/years";

function Table({ title, head, rows, note }: { title: string; head: string[]; rows: (string | number)[][]; note?: React.ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="t-h1">{title}</h2>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full max-w-3xl">
          <thead>
            <tr className="t-small border-b border-line align-bottom text-ink-muted">
              {head.map((h, i) => <th key={h + i} scope="col" className={`py-2 font-normal ${i ? "pl-3 text-right" : "text-left"}`}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-b border-line">
                {r.map((c, i) => (i ? <td key={i} className={`py-2 pl-3 text-right tabular-nums ${i === 1 ? "font-bold" : ""}`}>{c}</td> : <th key={i} scope="row" className="py-2 text-left font-semibold">{c}</th>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {note && <p className="t-small measure mt-3 text-ink-muted">{note}</p>}
    </section>
  );
}

export function SalaryTable({ lang, rules, min }: { lang: Locale; rules: Payroll[]; min: number }) {
  const bg = lang === "bg", eur = (v: number) => `€${fmt(v, lang)}`, latest = rules.at(-1)!;
  const amounts = [...new Set([min, 700, 800, 900, 1000, 1200, 1400, 1600, 1800, 2000, 2300, 2500, 3000, 4000, 5000])];
  const when = (r: Payroll, i: number) => (rules.length < 2 ? "" : i ? (bg ? `, от ${formatPeriod(r.from, lang)}` : `, from ${formatPeriod(r.from, lang)}`) : bg ? ", сега" : ", now");
  return (
    <Table
      title={bg ? "Бруто и нето: таблица" : "Gross and net: table"}
      head={[bg ? "Бруто" : "Gross", ...rules.map((r, i) => (bg ? `Чисто (нето)${when(r, i)}` : `Take-home${when(r, i)}`)), bg ? "Разход на работодателя" : "Cost to the employer"]}
      rows={amounts.map((g) => [eur(g), ...rules.map((r) => eur(net(g, r))), eur(taxes(g, { taxed: 0, fuel: 0 }, latest).cost)])}
      note={bg ? `€${fmt(min, lang)} е минималната заплата${rules.length > 1 ? ` от ${periodWords(latest.from, lang)}` : ""}` : `€${fmt(min, lang)} is the minimum wage${rules.length > 1 ? ` from ${periodWords(latest.from, lang)}` : ""}.`}
    />
  );
}

export function InflationTable({ lang, years, latest, lev, source }: { lang: Locale; years: YearRow[]; latest: { period: string; value: number }; lev: number; source: React.ReactNode }) {
  const bg = lang === "bg";
  return (
    <Table
      title={bg ? "Инфлация по години" : "Inflation by year"}
      head={[bg ? "Година" : "Year", bg ? "Средна инфлация" : "Average inflation", bg ? "Общо оттогава" : "In all since then", bg ? "100 лв. тогава са колкото" : "100 lev then is worth"]}
      rows={years.filter((y) => !y.to && y.before).map((y) => [y.year, fmtPct((y.value / y.before! - 1) * 100, lang), fmtPct((latest.value / y.value - 1) * 100, lang, 0), `€${fmt((100 / lev) * (latest.value / y.value), lang)}`])}
      note={<>{bg ? `Последните две колони са до ${periodWords(latest.period, lang)} Източник: ` : `The last two columns run to ${periodWords(latest.period, lang)}. Source: `}{source}</>}
    />
  );
}

export function RetireTables({ lang }: { lang: Locale }) {
  const bg = lang === "bg", now = Number(BUILD_MONTH.slice(0, 4));
  const age = (m: number) => `${Math.floor(m / 12)}${bg ? " г." : " y"}${m % 12 ? (bg ? ` ${m % 12} м.` : ` ${m % 12} m`) : ""}`;
  const span = (sex: Sex, year: number) => {
    // enough years of work, so the age alone decides
    const when = [0, 11].map((m) => plan(sex, toMonth(year, m), 50 * 12, 0)!.at);
    const say = (t: number) => formatPeriod(`${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`, lang);
    return when[1] < toMonth(now, 0) ? (bg ? "вече има право" : "already can") : `${say(when[0])} – ${say(when[1])}`;
  };
  const law = Array.from({ length: FIXED_UNTIL - now + 1 }, (_, i) => now + i), born = Array.from({ length: 15 }, (_, i) => now - 65 + i);
  return (
    <>
      <Table
        title={bg ? "Кога се пенсионират родените през…" : "When people born in each year retire"}
        head={[bg ? "Родени през" : "Born in", bg ? "Жени" : "Women", bg ? "Мъже" : "Men"]}
        rows={born.map((y) => [y, span("F", y), span("M", y)])}
        note={bg ? "От родените през януари до родените през декември, ако имат нужния стаж." : "From those born in January to those born in December, if they have worked long enough."}
      />
      <Table
        title={bg ? "Пенсионна възраст и стаж по години" : "Retirement age and years of work, by year"}
        head={[bg ? "Година" : "Year", bg ? "Жени" : "Women", bg ? "стаж" : "work", bg ? "Мъже" : "Men", bg ? "стаж" : "work"]}
        rows={law.map((y) => { const f = required("F", y), m = required("M", y); return [y, age(f.age), age(f.paid), age(m.age), age(m.paid)]; })}
        note={bg ? `За обикновен труд (трета категория). След ${FIXED_UNTIL} г. възрастта се обвързва с продължителността на живота и може да расте.` : `For ordinary work (third category). After ${FIXED_UNTIL} the age is tied to life expectancy and may rise.`}
      />
    </>
  );
}
