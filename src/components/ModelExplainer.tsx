import type { Model } from "@/lib/data";
import type { DriverId } from "@/lib/drivers";
import { STAGNATION_BAND } from "@/lib/drivers";
import type { Locale } from "@/lib/i18n";
import { fmt, fmtPct } from "@/lib/format";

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

export function ModelExplainer({ lang, model }: { lang: Locale; model: Model }) {
  const bg = lang === "bg";
  const p = model.blendProbs;
  const drivers = (Object.keys(model.contributions) as DriverId[]).sort((a, b) => Math.abs(model.contributions[b]) - Math.abs(model.contributions[a]));
  const max = Math.max(...drivers.map((d) => Math.abs(model.contributions[d])), 0.5);
  const seg = [
    { k: "fall", v: p.fall, label: bg ? `Спад над ${STAGNATION_BAND}%` : `Fall of more than ${STAGNATION_BAND}%`, cls: "bg-ink-muted/40" },
    { k: "stagnate", v: p.stagnate, label: bg ? `Застой (±${STAGNATION_BAND}%)` : `Stagnation (±${STAGNATION_BAND}%)`, cls: "bg-mist" },
    { k: "rise", v: p.rise, label: bg ? `Ръст над ${STAGNATION_BAND}%` : `Rise of more than ${STAGNATION_BAND}%`, cls: "bg-coral" },
  ];
  return (
    <div className="grid gap-10 border-t border-line py-10 lg:grid-cols-2 lg:gap-14">
      <div className="space-y-8">
        <div className="space-y-3">
          <h3 className="t-h2">{bg ? "Три възможни години" : "Three possible years"}</h3>
          <div className="flex h-4 w-full overflow-hidden rounded-full" role="img" aria-label={seg.map((x) => `${x.label}: ${fmt(x.v * 100, lang)}%`).join("; ")}>
            {seg.map((x) => (
              <div key={x.k} className={x.cls} style={{ width: `${x.v * 100}%` }} />
            ))}
          </div>
          <dl className="grid grid-cols-3 gap-3">
            {seg.map((x) => (
              <div key={x.k}>
                <dt className="t-small text-ink-muted">{x.label}</dt>
                <dd className="text-2xl font-extrabold">{fmt(x.v * 100, lang)}%</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="space-y-2">
          <h3 className="t-h2">{bg ? "След инфлацията" : "After inflation"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? `Очакваната инфлация за годината е около ${fmt(model.inflationPct, lang, 1)}%. Без нея крайната прогноза е ${fmtPct(model.blendRealPct.p50, lang)}, вероятно между ${fmtPct(model.blendRealPct.p10, lang, 0)} и ${fmtPct(model.blendRealPct.p90, lang, 0)}. Шанс жилищата да поскъпнат повече от общите цени: ${fmt(p.beatsInflation * 100, lang)}%. Само моделът с фактори е по-мрачен: ${fmtPct(model.realChangePct.p50, lang)} в реално изражение.`
              : `Inflation over the year is expected at about ${fmt(model.inflationPct, lang, 1)}%. Net of it, the final forecast is ${fmtPct(model.blendRealPct.p50, lang)}, likely between ${fmtPct(model.blendRealPct.p10, lang, 0)} and ${fmtPct(model.blendRealPct.p90, lang, 0)}. Chance homes rise faster than prices in general: ${fmt(p.beatsInflation * 100, lang)}%. The driver model on its own is gloomier: ${fmtPct(model.realChangePct.p50, lang)} in real terms.`}
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="t-h2">{bg ? "Два модела, една прогноза" : "Two models, one forecast"}</h3>
          <p className="measure text-ink-muted">
            {bg
              ? `Само по тренда цените биха поскъпнали с ${fmtPct(model.trendChangePct, lang)}. Моделът с фактори е по-предпазлив. Крайната прогноза ги смесва: ${fmt(model.weightDriver * 100, lang)}% модел с фактори и ${fmt((1 - model.weightDriver) * 100, lang)}% тренд, защото досега трендът е грешал по-малко (±${fmt(model.trendBacktest?.mape ?? 0, lang, 1)}% срещу ±${fmt(model.backtest?.mape ?? 0, lang, 1)}%).`
              : `On trend alone prices would rise ${fmtPct(model.trendChangePct, lang)}. The driver model is more cautious. The final forecast mixes them: ${fmt(model.weightDriver * 100, lang)}% driver model and ${fmt((1 - model.weightDriver) * 100, lang)}% trend, because the trend has missed by less so far (±${fmt(model.trendBacktest?.mape ?? 0, lang, 1)}% vs ±${fmt(model.backtest?.mape ?? 0, lang, 1)}%).`}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="t-h2">{bg ? "Кое натиска нагоре и кое надолу" : "What pushes up, what holds back"}</h3>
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
                  <span className={`font-extrabold ${v >= 0 ? "text-ink" : "text-ink-muted"}`}>
                    {v >= 0 ? "+" : "−"}
                    {fmt(Math.abs(v), lang, 1)} {bg ? "п.п." : "pp"}
                  </span>
                </div>
                <div className="relative mt-1.5 h-2.5 rounded-full bg-surface-2">
                  <span className="absolute inset-y-0 left-1/2 w-px bg-ink-muted/50" />
                  <span
                    className={`absolute inset-y-0 rounded-full ${v >= 0 ? "bg-ink" : "bg-ink-muted/60"}`}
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
  );
}
