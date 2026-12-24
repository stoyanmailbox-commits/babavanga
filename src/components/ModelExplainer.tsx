import type { Model } from "@/lib/data";
import type { DriverId } from "@/lib/drivers";
import type { MemberId, Outlook } from "@/lib/outlook";
import type { Episodes } from "@/lib/panel";
import type { Locale } from "@/lib/i18n";
import { fmt, fmtPct } from "@/lib/format";
import { Scenarios } from "./Scenarios";
import { toneBar, toneText } from "./tone";

type Text = { bg: string; en: string };

/** What each force is doing now, and why that matters for prices. */
const DRIVER_TEXT: Record<DriverId, Text & { up: Text; down: Text }> = {
  momentum: {
    bg: "Досегашният темп",
    en: "The pace so far",
    up: { bg: "Цените още набират скорост.", en: "Prices are still gathering speed." },
    down: { bg: "Поскъпването вече се забавя.", en: "Price growth is already slowing." },
  },
  credit: {
    bg: "Нови ипотеки",
    en: "New mortgages",
    up: { bg: "Хората теглят повече кредити, отколкото преди година, и купуват повече.", en: "People are borrowing more than a year ago, and buying more." },
    down: { bg: "Хората теглят по-малко кредити, ако извадим инфлацията, и купуват по-малко.", en: "Net of inflation, people are borrowing less, and buying less." },
  },
  rates: {
    bg: "Лихви",
    en: "Interest rates",
    up: { bg: "По-ниски са от преди година. Със същата вноска се тегли по-голям кредит.", en: "Lower than a year ago. The same monthly payment buys a bigger loan." },
    down: { bg: "По-високи са от преди година. Със същата вноска се тегли по-малък кредит.", en: "Higher than a year ago. The same monthly payment buys a smaller loan." },
  },
  permits: {
    bg: "Разрешения за строеж",
    en: "Building permits",
    up: { bg: "Стават повече. В миналото това е вървяло с растящи цени.", en: "There are more of them. In the past that went with rising prices." },
    down: { bg: "Стават по-малко. В миналото това е вървяло със забавяне на пазара.", en: "There are fewer of them. In the past that went with a slowing market." },
  },
  wages: {
    bg: "Заплати",
    en: "Wages",
    up: { bg: "Растат по-бързо от цените в магазина. Остават повече пари за жилище.", en: "They are outpacing prices in the shops. More is left for a home." },
    down: { bg: "Ако извадим инфлацията, растат по-бавно отпреди, а с тях и парите за жилище.", en: "Net of inflation they are growing more slowly than before, and so is the money for a home." },
  },
  gap: {
    bg: "Цени спрямо заплати",
    en: "Prices against wages",
    up: { bg: "Жилищата са по-достъпни от обичайното и има накъде да поскъпват.", en: "Homes are more affordable than usual, so prices have room to rise." },
    down: { bg: "Жилищата са поскъпнали повече от заплатите, затова се купуват по-трудно.", en: "Homes have risen more than wages, so they are harder to buy." },
  },
};

const MEMBER_TEXT: Record<MemberId, { name: Text; what: Text }> = {
  trend: { name: { bg: "Както досега", en: "As before" }, what: { bg: "Цените продължават по пътя си от последните години.", en: "Prices stay on the path of recent years." } },
  drivers: { name: { bg: "Според икономиката", en: "By the economy" }, what: { bg: "Гледаме заплатите, кредитите, лихвите и новото строителство.", en: "We look at wages, loans, interest rates and new building." } },
  europe: { name: { bg: "Както в други държави", en: "As in other countries" }, what: { bg: "Какво е станало там след подобен ръст на цените и подобни продажби.", en: "What happened there after similar price growth and similar sales." } },
  euroarea: { name: { bg: "Както в еврозоната", en: "As in the euro area" }, what: { bg: "Лихвите тръгват след Европейската централна банка.", en: "Rates follow the European Central Bank." } },
};

export function ModelExplainer({ lang, model, outlook, latest, episodes, inflationNow }: { lang: Locale; model: Model; outlook: Outlook; latest: number; episodes: Episodes | null; /** consumer price growth over the past year, % */ inflationNow: number }) {
  const bg = lang === "bg";
  const { p50 } = outlook.change, miss = outlook.score.mae;
  const all = (Object.keys(model.contributions) as DriverId[]).sort((a, b) => Math.abs(model.contributions[b]) - Math.abs(model.contributions[a]));
  const strong = (d: DriverId) => Math.abs(model.contributions[d]) >= 0.1;
  const drivers = all.filter(strong), idle = all.filter((d) => !strong(d));
  const max = Math.max(...drivers.map((d) => Math.abs(model.contributions[d])), 0.5);
  const real = (inflation: number) => fmtPct(((1 + p50 / 100) / (1 + inflation / 100) - 1) * 100, lang);
  const beaten = outlook.naiveMae < miss;
  const n = (v: number) => fmt(v, lang, 1);
  return (
    <div className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-10">
        <div className="space-y-4">
          <h3 className="t-h2">{bg ? "Какво може да се случи" : "What could happen"}</h3>
          <Scenarios lang={lang} o={outlook} latest={latest} />
        </div>

        <div className="space-y-2">
          <h3 className="t-h2">{bg ? "А ако извадим инфлацията?" : "And without inflation?"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? `Поскъпват не само жилищата, а и храната, токът и всичко останало. Ако другите цени се вдигнат с ${n(model.inflationPct)}%, колкото очаква сметката ни, от прогнозата ${fmtPct(p50, lang)} остава реална промяна от ${real(model.inflationPct)}. Ако се вдигнат с ${n(inflationNow)}%, колкото за последната година, остава ${real(inflationNow)}.`
              : `Homes are not the only thing getting dearer: so are food, power and everything else. If other prices rise by ${n(model.inflationPct)}%, as our calculation expects, the ${fmtPct(p50, lang)} forecast leaves a real change of ${real(model.inflationPct)}. If they rise by ${n(inflationNow)}%, as over the past year, it leaves ${real(inflationNow)}.`}
          </p>
        </div>

        {episodes && episodes.n >= 20 && (
          <div className="space-y-2">
            <h3 className="t-h2">{bg ? "Ако сделките намаляват, ще паднат ли и цените?" : "If sales fall, will prices fall too?"}</h3>
            <p className="measure text-ink-muted">
              {bg
                ? `Не непременно. Потърсихме в Европа моменти, в които цените са се вдигнали с поне 8% за година, а сделките са намалели с поне 10%. Намерихме ${episodes.n} такива тримесечия в ${episodes.countries} държави. Ето какво е станало година по-късно:`
                : `Not necessarily. We looked across Europe for moments when prices had risen at least 8% in a year while sales had dropped at least 10%. We found ${episodes.n} such quarters in ${episodes.countries} countries. A year later:`}
            </p>
            <ul className="measure list-disc space-y-1 pl-5 text-ink-muted">
              <li>{bg ? <>в <b className="text-ink">{fmt(episodes.slowed * 100, lang)} от 100</b> случая цените са растели по-бавно или са паднали</> : <>in <b className="text-ink">{fmt(episodes.slowed * 100, lang)} of 100</b> cases prices grew more slowly or fell</>}</li>
              <li>{bg ? <>само в <b className="text-ink">{fmt(episodes.fell * 100, lang)} от 100</b> цените наистина са паднали</> : <>in only <b className="text-ink">{fmt(episodes.fell * 100, lang)} of 100</b> did prices actually fall</>}</li>
              <li>{bg ? <>промяната точно по средата (медианата) е <b className="text-ink">{fmtPct(episodes.median, lang, 0)}</b></> : <>the change exactly in the middle (the median) was <b className="text-ink">{fmtPct(episodes.median, lang, 0)}</b></>}</li>
            </ul>
            <p className="measure text-ink-muted">{bg ? "Продавачите често предпочитат да чакат, вместо да свалят цената. Затова по-малкото сделки обикновено значат по-бавен ръст и по-голям риск, но не непременно спад." : "Sellers often prefer to wait rather than cut the price. So fewer sales usually mean slower growth and more risk, but not necessarily a fall."}</p>
          </div>
        )}
      </div>

      <div className="space-y-10">
        <div className="space-y-4">
          <h3 className="t-h2">{bg ? "Как стигаме до това число" : "How we get to this number"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? `Смятаме бъдещето по три начина и ги смесваме поравно. После подреждаме всички резултати от най-лошия до най-добрия. Прогнозата е този точно по средата: ${fmtPct(p50, lang, 0)}.`
              : `We work out the future in three ways and mix them equally. Then we line up all the results from worst to best. The forecast is the one exactly in the middle: ${fmtPct(p50, lang, 0)}.`}
          </p>
          <dl className="divide-y divide-line border-y border-line">
            {outlook.members.map((m) => (
              <div key={m.id} className="flex items-baseline justify-between gap-4 py-3">
                <dt>
                  <b className="block">{MEMBER_TEXT[m.id].name[lang]}</b>
                  <span className="t-small block text-ink-muted">{MEMBER_TEXT[m.id].what[lang]}</span>
                </dt>
                <dd className="text-lg font-extrabold">{fmtPct(m.change, lang, 0)}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-2">
          <h3 className="t-h2">{bg ? "Колко да му вярваме" : "How far to trust it"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? `Върнахме се ${outlook.origins} пъти назад и направихме прогноза само с известното тогава. Средно се е разминавала с ${n(miss)} процентни пункта. Затова при прогноза ${fmtPct(p50, lang, 0)} не е изненада да стане ${fmtPct(p50 - miss, lang, 0)} или ${fmtPct(p50 + miss, lang, 0)}.`
              : `We went back ${outlook.origins} times and made the forecast with only what was known then. On average it was off by ${n(miss)} percentage points. So with a forecast of ${fmtPct(p50, lang, 0)}, ending up at ${fmtPct(p50 - miss, lang, 0)} or ${fmtPct(p50 + miss, lang, 0)} would be no surprise.`}
          </p>
          <p className="measure text-ink-muted">
            {beaten
              ? bg
                ? `Едно съвсем просто правило, „ще е като миналата година“, се е разминавало по-малко: с ${n(outlook.naiveMae)}. Така е, защото през целия този период цените само са растели. То обаче никога няма да познае кога посоката се обръща, затова не разчитаме само на него.`
                : `A very simple rule, "same as last year", was off by less: ${n(outlook.naiveMae)}. That is because prices only rose throughout that period. But it can never tell when the direction turns, so we do not rely on it alone.`
              : bg
                ? `Простото правило „ще е като миналата година“ се е разминавало с ${n(outlook.naiveMae)}.`
                : `The simple rule "same as last year" was off by ${n(outlook.naiveMae)}.`}
          </p>
        </div>

        {drivers.length > 0 && (
          <div className="space-y-4">
            <h3 className="t-h2">{bg ? "Какво дърпа цените нагоре и какво надолу" : "What pulls prices up, and what pulls them down"}</h3>
            <p className="measure text-ink-muted">
              {bg
                ? `Това е вторият начин отблизо. Сравняваме с обичайната година, без инфлацията. „${signed(model.contributions[drivers[0]], lang)}“ значи, че заради тази причина цените растат с ${n(Math.abs(model.contributions[drivers[0]]))} процентни пункта ${model.contributions[drivers[0]] < 0 ? "по-малко" : "повече"}.`
                : `This is the second way, up close. We compare with a usual year, without inflation. "${signed(model.contributions[drivers[0]], lang)}" means this one thing makes prices grow ${n(Math.abs(model.contributions[drivers[0]]))} percentage points ${model.contributions[drivers[0]] < 0 ? "less" : "more"}.`}
            </p>
            <ul className="space-y-4">
              {drivers.map((d) => {
                const v = model.contributions[d];
                const w = (Math.abs(v) / max) * 50;
                const t = DRIVER_TEXT[d];
                return (
                  <li key={d}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-bold">{t[lang]}</span>
                      <span className={`font-extrabold ${toneText(v)}`}>{signed(v, lang)}</span>
                    </div>
                    <div className="relative mt-1.5 h-2.5 rounded-full bg-surface-2" aria-hidden>
                      <span className="absolute inset-y-0 left-1/2 w-px bg-ink-muted/50" />
                      <span
                        className={`absolute inset-y-0 rounded-full ${toneBar(v)}`}
                        style={v >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                      />
                    </div>
                    <p className="t-small mt-1 text-ink-muted">{(v >= 0 ? t.up : t.down)[lang]}</p>
                  </li>
                );
              })}
            </ul>
            {idle.length > 0 && (
              <p className="t-small text-ink-muted">
                {bg ? "Почти без влияние в момента: " : "Barely matter right now: "}
                {idle.map((d) => DRIVER_TEXT[d][lang].toLowerCase()).join(", ")}.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const signed = (v: number, lang: Locale) => `${v >= 0 ? "+" : "−"}${fmt(Math.abs(v), lang, 1)}`;
