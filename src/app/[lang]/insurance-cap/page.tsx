import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnswerPage, Block, Note } from "@/components/AnswerPage";
import { Grid } from "@/components/Grid";
import { CAP_ACT, CAPS, SELF_MIN, capChange, capNext, capNow } from "@/lib/caps";
import { fmt, fmtPct, periodWords } from "@/lib/format";
import { isLocale } from "@/lib/i18n";
import { net, payrollIn, shareBelow } from "@/lib/pay";
import { capSeo, pageMeta } from "@/lib/seo";
import { payData } from "@/lib/tools";

export async function generateMetadata({ params }: PageProps<"/[lang]/insurance-cap">): Promise<Metadata> {
  const { lang } = await params;
  return isLocale(lang) ? pageMeta(lang, "insurance-cap", capSeo(lang)) : {};
}

export default async function InsuranceCap({ params }: PageProps<"/[lang]/insurance-cap">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const bg = lang === "bg", now = capNow(), next = capNext(), { main, before } = capChange();
  const eur = (v: number, d = 0) => `€${fmt(v, lang, d)}`, r = payrollIn(main.from), old = { ...r, cap: before.value };
  const above = Math.round((1 - shareBelow(payData(lang).points, main.value)) * 100);
  const cost = (g: number, x: typeof r) => g + Math.min(g, x.cap) * x.employer;
  const loss = net(main.value, old) - net(main.value, r);
  return (
    <AnswerPage
      lang={lang}
      topic="wages"
      path="insurance-cap"
      name={bg ? "Максимален осигурителен доход" : "Social security cap"}
      question={bg ? "Колко е максималният осигурителен доход?" : "What is the social security cap in Bulgaria?"}
      figures={[now, ...(next ? [next] : [])].map((c) => ({ big: eur(c.value), label: c === next ? (bg ? `от 1 ${periodWords(c.from, lang)}` : `from 1 ${periodWords(c.from, lang)}`) : bg ? "сега, на месец" : "now, a month" }))}
      intro={
        <>
          <p>
            {bg
              ? `Това е осигурителният праг: осигуровки се плащат само върху първите ${eur(now.value)} от месечната заплата${next ? `, а от ${periodWords(next.from, lang)} върху първите ${eur(next.value)}` : ""}. За всичко над прага се плаща само данък. По нашата сметка около ${above} от 100 работещи получават повече от ${eur(main.value)}.`
              : `Contributions are charged only on the first ${eur(now.value)} of monthly pay${next ? `, and from ${periodWords(next.from, lang)} on the first ${eur(next.value)}` : ""}. Anything above the cap is only taxed. By our estimate, about ${above} of 100 workers earn more than ${eur(main.value)}.`}
          </p>
          <p className="text-base text-ink-muted">
            {bg
              ? `Прагът е и таван на дохода, по който се смятат болничните и майчинството. Самоосигуряващите се плащат поне върху ${eur(SELF_MIN.value)} на месец от ${periodWords(SELF_MIN.from, lang)}`
              : `The cap also limits the income that sick pay and maternity pay are worked out from. The self-employed pay on at least ${eur(SELF_MIN.value)} a month from ${periodWords(SELF_MIN.from, lang)}.`}
          </p>
        </>
      }
      tool={{ path: "tools/net-salary", text: bg ? "Сметнете колко остава чисто (нето) от вашата заплата" : "Work out what is left of your own pay" }}
      topics={["wages", "pensions", "finance"]}
    >
      <Block title={bg ? `Какво се променя от ${periodWords(main.from, lang)}` : `What changes from ${periodWords(main.from, lang)}`}>
        <p className="measure mt-3 text-lg">
          {bg
            ? `Прагът се вдига от ${eur(before.value)} на ${eur(main.value)}. Ако заплатата ви е до ${eur(before.value)} бруто, за вас нищо не се променя. Ако е ${eur(main.value)} или повече, получавате с ${eur(loss, 2)} по-малко на месец, а работодателят плаща с ${eur((main.value - before.value) * r.employer, 2)} повече.`
            : `The cap goes from ${eur(before.value)} to ${eur(main.value)}. If you earn up to ${eur(before.value)} gross, nothing changes for you. If you earn ${eur(main.value)} or more, you take home ${eur(loss, 2)} less a month, and your employer pays ${eur((main.value - before.value) * r.employer, 2)} more.`}
        </p>
        <Grid
          head={bg ? ["Брутна заплата", "Чисто (нето)", "Преди", "Цена за работодателя"] : ["Gross pay", "Take-home", "Before", "Cost to the employer"]}
          rows={[2000, main.value, 3000, 4000, 5000].map((g) => ({ key: String(g), name: eur(g), cells: [eur(net(g, r)), eur(net(g, old)), eur(cost(g, r))] }))}
        />
        <Note>
          {bg
            ? `За обикновен трудов договор и човек, роден след 1959 г.: ${fmt(r.employee * 100, lang, 2)}% осигуровки от работника, ${fmt(r.employer * 100, lang, 2)}% от работодателя и 10% данък.`
            : `For a standard contract and someone born after 1959: ${fmt(r.employee * 100, lang, 2)}% contributions from the worker, ${fmt(r.employer * 100, lang, 2)}% from the employer and 10% tax.`}
        </Note>
      </Block>
      <Block title={bg ? "Максималният осигурителен доход по години" : "The cap year by year"}>
        <Grid
          head={bg ? ["В сила от", "На месец", "В левове", "Увеличение"] : ["In force from", "A month", "In lev", "Rise"]}
          rows={CAPS.map((c, i) => ({ key: c.from, name: periodWords(c.from, lang), cells: [eur(c.value), c.lev ? fmt(c.lev, lang) : "–", i ? fmtPct((c.value / CAPS[i - 1].value - 1) * 100, lang) : "–"] })).reverse()}
        />
        <Note>
          {bg ? "Годините в левове са превърнати в евро по 1,95583. Източник: бюджетните закони за общественото осигуряване. Последният е " : "Years in lev are converted at 1.95583. Source: the yearly social security budget acts. The latest is the "}
          <a className="underline underline-offset-2" href={CAP_ACT.url} target="_blank" rel="noreferrer">{CAP_ACT[lang]}</a>
        </Note>
      </Block>
    </AnswerPage>
  );
}
