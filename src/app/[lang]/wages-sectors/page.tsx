import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerPage, Block, Note, Source } from "@/components/AnswerPage";
import { Grid } from "@/components/Grid";
import { toneText } from "@/components/tone";
import { fmt, fmtPct, periodWords } from "@/lib/format";
import { isLocale } from "@/lib/i18n";
import { net } from "@/lib/pay";
import { sectorPay, sectorYears } from "@/lib/sectors";
import { pageMeta, sectorsSeo } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/wages-sectors">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "wages-sectors", sectorsSeo(lang)) : {};
}

export default async function WagesSectors({ params }: PageProps<"/[lang]/wages-sectors">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", { rows, to, source } = sectorPay(lang), years = sectorYears(), eur = (v: number) => `€${fmt(v, lang)}`;
  const top = rows[0], low = rows.at(-1)!, of = (code: string) => rows.find((r) => r.code === code)!, school = of("P"), health = of("Q");
  return (
    <AnswerPage
      lang={lang}
      topic="wages"
      path="wages-sectors"
      name={bg ? "Заплати по сектори" : "Pay by sector"}
      question={bg ? "Колко са заплатите по сектори?" : "What do people earn in each sector in Bulgaria?"}
      figures={[top, low].map((r) => ({ big: eur(r.pay), label: r.name, note: bg ? `бруто на месец, ${eur(net(r.pay))} чисто (нето)` : `gross a month, ${eur(net(r.pay))} take-home` }))}
      intro={<p>{bg ? `Най-високо платеният сектор получава ${fmt(top.pay / low.pay, lang, 1)} пъти колкото най-ниско платеният. Сумите са средни за трите месеца до ${periodWords(to, lang)}` : `The best-paid sector earns ${fmt(top.pay / low.pay, lang, 1)} times as much as the lowest-paid. Amounts are averages for the three months to ${periodWords(to, lang)}.`}</p>}
      tool={{ path: "tools/pay", text: bg ? "Вижте колко хора получават по-малко от вас" : "See how many people earn less than you" }}
      topics={["wages", "labour", "prices"]}
    >
      <Block title={bg ? "Средна заплата по сектори" : "Average pay by sector"}>
        <Grid
          head={bg ? ["Сектор", "Бруто", "Чисто (нето)", "За 1 година"] : ["Sector", "Gross", "Take-home", "In a year"]}
          rows={rows.map((r) => ({ key: r.code, name: r.name, cells: [eur(r.pay), eur(net(r.pay)), <span key="y" className={toneText(r.year)}>{fmtPct(r.year, lang)}</span>] }))}
        />
        <Note>{bg ? "На месец, за всички наети в сектора. Източник: " : "A month, for everyone employed in the sector. Source: "}<Source of={source} lang={lang} /></Note>
      </Block>
      <Block title={bg ? "Колко получават учителите и лекарите?" : "What do teachers and doctors earn?"}>
        <p className="measure mt-3 text-lg">
          {bg
            ? `Статистиката дава заплатите всеки месец по сектори, а не по професии. В образованието средната заплата е ${eur(school.pay)} бруто, или ${eur(net(school.pay))} чисто (нето). В нея влизат учителите, но и помощният персонал и университетите. В здравеопазването и социалната работа е ${eur(health.pay)} бруто, или ${eur(net(health.pay))} чисто (нето): за лекари, сестри, санитари и социални работници заедно. Затова един лекар обикновено получава повече от средното, а един санитар по-малко.`
            : `Monthly statistics give pay by sector, not by profession. In education the average is ${eur(school.pay)} gross, or ${eur(net(school.pay))} take-home. That covers teachers, but also support staff and universities. In health and social work it is ${eur(health.pay)} gross, or ${eur(net(health.pay))} take-home, for doctors, nurses, orderlies and social workers together. So a doctor usually earns more than the average, and an orderly less.`}
        </p>
      </Block>
      <Block title={bg ? "По години" : "Year by year"}>
        <div className="overflow-x-auto">
          <Grid
            wide
            head={bg ? ["Година", "ИТ и медии", "Образование", "Здраве", "Държавно управление", "Промишленост", "Търговия"] : ["Year", "IT and media", "Education", "Health", "Public administration", "Manufacturing", "Trade"]}
            rows={years.map((y) => ({ key: y.year, name: `${y.year}${y.to ? "*" : ""}`, cells: y.values.map((v) => (v === null ? "–" : eur(v))) }))}
          />
        </div>
        <Note>{bg ? "Средна брутна заплата на месец. " : "Average gross pay a month. "}{years[0].to && (bg ? `* До ${periodWords(years[0].to, lang)} ` : `* To ${periodWords(years[0].to, lang)}. `)}{bg ? "Годините в левове са превърнати в евро." : "Years in lev are converted to euro."}</Note>
      </Block>
    </AnswerPage>
  );
}
