import Link from "next/link";
import { getTable } from "@/lib/data";
import { DISTRICT_PAGES, districtPay } from "@/lib/districts";
import { fmt, periodWords } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { Grid } from "./Grid";
import { DISTRICTS } from "@/lib/regions";

/** Every district by name; `not` is the one already open. */
export function DistrictLinks({ lang, not }: { lang: Locale; not?: string }) {
  const bg = lang === "bg";
  const list = DISTRICT_PAGES.map((d) => ({ ...d, name: DISTRICTS[d.code][lang] })).sort((a, b) => a.name.localeCompare(b.name, lang));
  return (
    <section className="pt-14">
      <h2 className="t-h1">{not ? (bg ? "Другите области" : "The other districts") : bg ? "Вашата област отблизо" : "Your district up close"}</h2>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
        {list.filter((d) => d.slug !== not).map((d) => (
          <li key={d.slug} className="border-b border-line">
            <Link href={`/${lang}/regions/${d.slug}/`} className="block py-2.5 font-bold hover:underline">{d.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** All districts by what people live on, richest first, each linking to its page. */
export function DistrictRanking({ lang }: { lang: Locale }) {
  const bg = lang === "bg", t = getTable("income-district")!, year = t.periods.at(-1)!, eur = (v: number) => `€${fmt(v, lang)}`;
  const rows = DISTRICT_PAGES.map((d) => ({ ...d, name: DISTRICTS[d.code][lang], pay: districtPay(d.code), income: t.rows.find((r) => r.code === d.code)!.values[year] })).sort((a, b) => b.income - a.income);
  const top = rows[0], low = rows.at(-1)!;
  return (
    <section className="pt-14">
      <h2 className="t-h1">{bg ? "Коя е най-богатата и най-бедната област?" : "Which district is richest, and which is poorest?"}</h2>
      <p className="measure mt-3 text-lg">
        {bg
          ? `По доходи най-богата е ${top.name}, а най-бедна ${low.name}. Медианният доход е ${eur(top.income)} на година в първата и ${eur(low.income)} в последната.`
          : `By income, ${top.name} is the richest and ${low.name} the poorest. Median income is ${eur(top.income)} a year in the first and ${eur(low.income)} in the last.`}
      </p>
      <Grid
        head={bg ? ["Област", "Медианен доход на година", "Средна заплата"] : ["District", "Median income a year", "Average pay"]}
        rows={rows.map((r) => ({ key: r.code, name: <Link href={`/${lang}/regions/${r.slug}/`} className="underline decoration-line underline-offset-2 hover:decoration-ink">{r.name}</Link>, cells: [eur(r.income), eur(r.pay.value)] }))}
      />
      <p className="t-small measure mt-3 text-ink-muted">
        {bg ? `Медианен доход: на човек в домакинството, ${year} г.; половината хора в областта живеят с повече, половината с по-малко. Заплата: бруто на месец, средно за трите месеца до ${periodWords(top.pay.to, lang)} Източник: ` : `Median income: per person in the household, ${year}; half the district's people live on more, half on less. Pay: gross a month, average of the three months to ${periodWords(top.pay.to, lang)}. Source: `}
        <a className="underline underline-offset-2" href={t.source.url} target="_blank" rel="noreferrer">{t.source.name[lang]}</a>
      </p>
    </section>
  );
}
