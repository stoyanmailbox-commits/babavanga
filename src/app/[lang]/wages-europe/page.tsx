import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flag } from "@/components/Flag";
import { TrailLd } from "@/components/JsonLd";
import { TopicLinks } from "@/components/NextUp";
import { EU_AVERAGE, placeName } from "@/lib/europe";
import { fmt, periodWords } from "@/lib/format";
import { isLocale } from "@/lib/i18n";
import { pageMeta, wagesEuropeSeo } from "@/lib/seo";
import { wagesEurope } from "@/lib/tools";
import { topicBySlug } from "@/lib/topics";

const Src = ({ id }: { id: string }) => <a className="underline underline-offset-2" href={`https://ec.europa.eu/eurostat/databrowser/view/${id}/default/table`} target="_blank" rel="noreferrer">{id}</a>;

export async function generateMetadata({ params }: PageProps<"/[lang]/wages-europe">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "wages-europe", wagesEuropeSeo(lang)) : {};
}

export default async function WagesEurope({ params }: PageProps<"/[lang]/wages-europe">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", { rows, quarter, surveyYear, taxYear, priceYear } = wagesEurope();
  const eur = (v: number) => `€${fmt(v, lang)}`, th = "py-2 pl-3 text-right font-normal", td = "py-2 pl-3 text-right tabular-nums";
  const eu = rows.find((r) => r.code === EU_AVERAGE)!, home = rows.find((r) => r.code === "BG")!;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 sm:px-8">
      <TrailLd lang={lang} steps={[{ name: topicBySlug("wages")!.title[lang], path: "wages" }, { name: bg ? "Заплатите в Европа" : "Pay across Europe", path: "wages-europe" }]} />
      <header className="space-y-6 pb-10 pt-8 lg:pt-12">
        <div className="space-y-3">
          <p className="text-sm font-semibold"><Link href={`/${lang}/wages/`} className="text-ink-muted underline underline-offset-2">{topicBySlug("wages")!.title[lang]}</Link></p>
          <h1 className="t-h1 text-balance">{bg ? "Колко са средните заплати в Европа?" : "What is average pay across Europe?"}</h1>
        </div>
        <div className="flex flex-wrap gap-x-16 gap-y-6">
          {[home, eu].map((r) => (
            <div key={r.code}>
              <p className="t-display">{eur(r.gross)}</p>
              <p className="text-lg font-bold">{placeName(r.code, lang)}</p>
              <p className="text-ink-muted">{bg ? `бруто на месец, ${eur(r.net)} чисто (нето)` : `gross a month, ${eur(r.net)} take-home`}</p>
            </div>
          ))}
        </div>
        <p className="measure text-lg">
          {bg
            ? `Средната брутна заплата в ЕС е ${fmt(eu.gross / home.gross, lang, 1)} пъти колкото в България. Щом сметнем данъците и цените, разликата намалява на ${fmt(eu.buys / home.buys, lang, 1)} пъти.`
            : `Average gross pay in the EU is ${fmt(eu.gross / home.gross, lang, 1)} times Bulgaria's. After taxes and prices the gap narrows to ${fmt(eu.buys / home.buys, lang, 1)} times.`}
        </p>
      </header>
      <section>
        <h2 className="t-h1">{bg ? "Средна заплата по държави" : "Average pay by country"}</h2>
        <table className="mt-5 w-full max-w-3xl">
          <thead>
            <tr className="t-small border-b border-line align-bottom text-ink-muted">
              <th scope="col" className="py-2 text-left font-normal">{bg ? "Държава" : "Country"}</th>
              <th scope="col" className={th}>{bg ? "Бруто" : "Gross"}</th>
              <th scope="col" className={th}>{bg ? "Чисто (нето)" : "Take-home"}</th>
              <th scope="col" className={th}>{bg ? "По български цени" : "At Bulgarian prices"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.code} className={`border-b border-line ${r.code === "BG" || r.code === EU_AVERAGE ? "bg-surface-2" : ""}`}>
                <th scope="row" className="py-2 text-left font-semibold"><span className="flex items-center gap-2.5"><Flag code={r.code} className="size-5 shrink-0" />{placeName(r.code, lang)}</span></th>
                <td className={`${td} font-bold`}>{eur(r.gross)}</td>
                <td className={td}>{eur(r.net)}</td>
                <td className={td}>{eur(r.buys)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="measure mt-5 space-y-3 text-ink-muted">
          <p>
            {bg
              ? `Сумите са на месец, за хора на пълен работен ден, без държавната администрация. Последното общо изследване е от октомври ${surveyYear} г. Оттогава ги увеличаваме с ръста на заплатите във всяка държава до ${periodWords(quarter, lang)}, затова са приблизителни. По същата причина числото за България се различава от месечната средна заплата, която обхваща и хората на непълен ден, и администрацията.`
              : `Amounts are monthly, for full-time workers outside public administration. The last common survey is from October ${surveyYear}. Since then we raise them with pay growth in each country up to ${periodWords(quarter, lang)}, so they are approximate. For the same reason Bulgaria's figure differs from the monthly average wage, which also covers part-time workers and administration.`}
          </p>
          <p>
            {bg
              ? `„Чисто (нето)“ е за човек без деца, по данъците от ${taxYear} г. „По български цени“ показва какво се купува с тези пари: по-скъпите държави падат, по цени от ${priceYear} г. Източници: Евростат, `
              : `Take-home is for a person without children, under ${taxYear} taxes. “At Bulgarian prices” shows what the money buys: dearer countries come down, at ${priceYear} prices. Sources: Eurostat, `}
            <Src id="earn_ses_monthly" />, <Src id="lc_lci_r2_q" />, <Src id="earn_nt_net" />, <Src id="prc_ppp_ind_1" />.
          </p>
        </div>
      </section>
      <section className="space-y-5 pt-14">
        <h2 className="t-h1">{bg ? "А вашата заплата?" : "And your own pay?"}</h2>
        <Link href={`/${lang}/tools/pay/`} className="t-h2 block rounded-2xl bg-ink p-6 text-bg transition-transform hover:-translate-y-0.5">{bg ? "Вижте къде бихте били с нея в друга държава" : "See where it would put you in another country"}</Link>
        <TopicLinks lang={lang} slugs={["wages", "prices", "labour"]} />
      </section>
    </main>
  );
}
