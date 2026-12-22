import type { Model } from "@/lib/data";
import type { DriverId } from "@/lib/drivers";
import type { MemberId, Outlook } from "@/lib/outlook";
import type { Episodes } from "@/lib/panel";
import type { Locale } from "@/lib/i18n";
import { fmt, fmtPct } from "@/lib/format";
import { Scenarios } from "./Scenarios";
import { toneBar, toneText } from "./tone";

const DRIVER_TEXT: Record<DriverId, { bg: string; en: string; up: { bg: string; en: string }; down: { bg: string; en: string } }> = {
  momentum: {
    bg: "Инерция на цените",
    en: "Price momentum",
    up: { bg: "цените още набират скорост", en: "prices are still gathering speed" },
    down: { bg: "поскъпването се забавя", en: "price growth is slowing" },
  },
  credit: {
    bg: "Нови ипотеки",
    en: "New mortgages",
    up: { bg: "теглят се повече кредити, отколкото преди година", en: "more is being borrowed than a year ago" },
    down: { bg: "новите кредити (без инфлацията) намаляват", en: "new lending, net of inflation, is shrinking" },
  },
  rates: {
    bg: "Лихви",
    en: "Interest rates",
    up: { bg: "лихвите са по-ниски от преди година", en: "rates are lower than a year ago" },
    down: { bg: "лихвите са по-високи от преди година", en: "rates are higher than a year ago" },
  },
  permits: {
    bg: "Ново строителство",
    en: "New construction",
    up: { bg: "разрешенията за строеж растат", en: "building permits are rising" },
    down: { bg: "разрешенията за строеж рязко намаляват", en: "building permits are falling sharply" },
  },
  wages: {
    bg: "Заплати",
    en: "Wages",
    up: { bg: "заплатите растат по-бързо от цените", en: "pay is outpacing prices" },
    down: { bg: "реалният ръст на заплатите се забавя", en: "real pay growth is slowing" },
  },
  gap: {
    bg: "Достъпност",
    en: "Affordability",
    up: { bg: "жилищата са по-достъпни от обичайното спрямо доходите", en: "homes are cheaper than usual relative to incomes" },
    down: { bg: "цените са избягали пред доходите и това тегли надолу", en: "prices have run ahead of incomes, which drags growth down" },
  },
};

const MEMBER_TEXT: Record<MemberId, { bg: string; en: string }> = {
  trend: { bg: "Тренд: цените продължават по досегашния си път", en: "Trend: prices keep to their recent path" },
  drivers: { bg: "Фактори: кредити, лихви, строителство, заплати и достъпност", en: "Drivers: lending, rates, construction, wages and affordability" },
  europe: { bg: "Европа: какво е следвало при подобен ръст и подобни продажби", en: "Europe: what followed similar growth and similar sales" },
  euroarea: { bg: "Еврозона: лихвите следват ЕЦБ", en: "Euro area: rates follow the ECB" },
};

export function ModelExplainer({ lang, model, outlook, latest, episodes, inflationNow }: { lang: Locale; model: Model; outlook: Outlook; latest: number; episodes: Episodes | null; /** consumer price growth over the past year, % */ inflationNow: number }) {
  const bg = lang === "bg";
  const drivers = (Object.keys(model.contributions) as DriverId[]).sort((a, b) => Math.abs(model.contributions[b]) - Math.abs(model.contributions[a]));
  const max = Math.max(...drivers.map((d) => Math.abs(model.contributions[d])), 0.5);
  const real = (inflation: number) => fmtPct(((1 + outlook.change.p50 / 100) / (1 + inflation / 100) - 1) * 100, lang);
  const beaten = outlook.naiveMae < outlook.score.mae;
  return (
    <div className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-8">
        <div className="space-y-3">
          <h3 className="t-h2">{bg ? "Какво може да се случи" : "What could happen"}</h3>
          <Scenarios lang={lang} o={outlook} latest={latest} />
        </div>

        {episodes && episodes.n >= 20 && (
          <div className="space-y-2">
            <h3 className="t-h2">{bg ? "Сделките падат, цените растат. А после?" : "Sales fall while prices rise. Then what?"}</h3>
            <p className="measure text-ink-muted">
              {bg
                ? `Намерихме ${episodes.n} такива тримесечия в ${episodes.countries} европейски държави: цените растат с поне 8% за година, а сделките са намалели с поне 10%. През следващата година поскъпването се е забавило в ${fmt(episodes.slowed * 100, lang)}% от случаите, но цените са паднали само в ${fmt(episodes.fell * 100, lang)}%. По средата стои ръст от ${fmtPct(episodes.median, lang, 0)}. По-малко сделки обичайно значат по-бавен ръст и по-голям риск, не непременно спад: продавачите често предпочитат да чакат, вместо да свалят цената.`
                : `We found ${episodes.n} such quarters in ${episodes.countries} European countries: prices up at least 8% on the year, sales down at least 10%. Over the following year price growth slowed in ${fmt(episodes.slowed * 100, lang)}% of cases, but prices fell in only ${fmt(episodes.fell * 100, lang)}%. The middle outcome was ${fmtPct(episodes.median, lang, 0)}. Fewer sales usually mean slower growth and more risk, not necessarily a fall: sellers often prefer to wait rather than cut the price.`}
            </p>
          </div>
        )}

        <div className="space-y-2">
          <h3 className="t-h2">{bg ? "След инфлацията" : "After inflation"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? `Средната прогноза е ${fmtPct(outlook.change.p50, lang)}. Ако инфлацията се забави до ${fmt(model.inflationPct, lang, 1)}%, както очаква моделът ни, това е ${real(model.inflationPct)} реално. Ако остане ${fmt(inflationNow, lang, 1)}%, колкото е сега, остават ${real(inflationNow)}.`
              : `The middle forecast is ${fmtPct(outlook.change.p50, lang)}. If inflation slows to ${fmt(model.inflationPct, lang, 1)}%, as our model expects, that is ${real(model.inflationPct)} in real terms. If it stays at today's ${fmt(inflationNow, lang, 1)}%, ${real(inflationNow)} is left.`}
          </p>
        </div>
      </div>

      <div className="space-y-10">
      <div className="space-y-4">
        <h3 className="t-h2">{bg ? "Три модела, една прогноза" : "Three models, one forecast"}</h3>
        <dl className="divide-y divide-line border-y border-line">
          {outlook.members.map((m) => (
            <div key={m.id} className="flex items-baseline justify-between gap-4 py-3">
              <dt>{MEMBER_TEXT[m.id][lang]}</dt>
              <dd className="whitespace-nowrap text-right">
                <b className="text-lg">{fmtPct(m.change, lang, 0)}</b>
                <span className="t-small block text-ink-muted">{bg ? "грешка" : "miss"} ±{fmt(m.mae, lang, 1)} {bg ? "п.п." : "pp"}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="t-small measure text-ink-muted">
          {bg
            ? `Всеки модел има еднаква тежест. Заедно са грешили средно с ${fmt(outlook.score.mae, lang, 1)} п.п. в ${outlook.origins} проверки назад.`
            : `Each model has equal weight. Together they missed by ${fmt(outlook.score.mae, lang, 1)} pp on average in ${outlook.origins} past tests.`}{" "}
          {beaten
            ? bg
              ? `Простото „като миналата година“ е грешило по-малко (${fmt(outlook.naiveMae, lang, 1)} п.п.), защото през целия този период цените само са растели. Затова не разчитаме само на него: то не може да предвиди обрат.`
              : `Simply assuming "same as last year" missed by less (${fmt(outlook.naiveMae, lang, 1)} pp), because prices only rose throughout that period. We do not rely on it alone for that reason: it can never see a turn coming.`
            : bg
              ? `Простото „като миналата година“ е грешило с ${fmt(outlook.naiveMae, lang, 1)} п.п.`
              : `Simply assuming "same as last year" missed by ${fmt(outlook.naiveMae, lang, 1)} pp.`}
        </p>
      </div>

      <div className="space-y-4">
        <h3 className="t-h2">{bg ? "Модел с фактори: кое натиска нагоре и кое надолу" : "Driver model: what pushes up, what holds back"}</h3>
        <p className="t-small measure text-ink-muted">
          {bg
            ? "Принос към реалното изменение през следващата година, в процентни пунктове, спрямо обичайния темп."
            : "Contribution to the real change over the coming year, in percentage points, relative to the usual pace."}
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
                  <span className={`font-extrabold ${toneText(v)}`}>
                    {v >= 0 ? "+" : "−"}
                    {fmt(Math.abs(v), lang, 1)} {bg ? "п.п." : "pp"}
                  </span>
                </div>
                <div className="relative mt-1.5 h-2.5 rounded-full bg-surface-2">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-ink-muted/50" />
                  <span
                    className={`absolute inset-y-0 rounded-full ${toneBar(v)}`}
                    style={v >= 0 ? { left: "50%", width: `${w}%` } : { right: "50%", width: `${w}%` }}
                  />
                </div>
                <p className="t-small mt-1 text-ink-muted">
                  {Math.abs(v) < 0.1 ? (bg ? "почти без влияние в момента" : "barely matters right now") : (v >= 0 ? t.up : t.down)[lang]}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
      </div>
    </div>
  );
}
