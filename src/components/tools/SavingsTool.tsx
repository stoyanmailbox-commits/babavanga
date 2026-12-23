"use client";
import { useMemo, useState } from "react";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import { ui, type Locale } from "@/lib/i18n";
import { accountPath, depositPath, type Monthly } from "@/lib/savings";
import { savingsCard } from "@/lib/share";
import { ForecastChart } from "../charts/ForecastChart";
import { toneText } from "../tone";
import type { SavingsAbroad } from "@/lib/abroad";
import { inPlace, isAverage } from "@/lib/europe";
import { EuropeCards, EuropePicker, EuropeRanking, type Picked } from "./Europe";
import { Field } from "./Field";
import { Share } from "./Share";

/** An old sum in today's prices, kept at home, in an account or in deposits. */
export function SavingsTool({ lang, cpi, account, deposit, europe }: { lang: Locale; europe: SavingsAbroad; cpi: Monthly; account: Monthly; deposit: Monthly }) {
  const bg = lang === "bg";
  const months = useMemo(() => cpi.map(([p]) => p).filter((p) => p >= deposit[0][0] && p >= account[0][0]), [cpi, deposit, account]);
  const last = months.at(-1)!;
  const years = [...new Set(months.map((p) => p.slice(0, 4)))].filter((y) => `${y}-01` < last && months.includes(`${y}-01`)).reverse();
  const [text, setText] = useState("5000") /* savings per person in banks five years ago: €32 bn among 6.9 million */;
  const [year, setYear] = useState(String(Number(last.slice(0, 4)) - 5));
  const [place, setPlace] = useState<"cash" | "account" | "deposit">("account");
  const from = `${year}-01`;
  const n = Number(text.replace(",", "."));
  const sum = text.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;

  const paths = useMemo(() => {
    const price = new Map(cpi);
    const span = months.slice(months.indexOf(from));
    const deflator = span.map((p) => price.get(p)! / price.get(from)!);
    return { span, deflator, cash: span.map(() => 1), account: accountPath(account, from, months), deposit: depositPath(deposit, from, months) };
  }, [cpi, months, account, deposit, from]);
  const history = useMemo(() => (sum === null ? [] : paths.span.map((period, i) => ({ period, value: (sum * paths[place][i]) / paths.deflator[i] }))), [paths, place, sum]);
  const labels = useMemo(() => ({ measured: bg ? "какво купуват" : "what it buys", forecast: ui.forecast[lang], range80: "", range50: "" }), [bg, lang]);
  const flat = useMemo(() => (sum === null ? undefined : { name: bg ? "сумата в началото" : "the sum at the start", obs: paths.span.map((period) => ({ period, value: sum })) }), [paths, sum, bg]);

  const places = [
    { id: "cash", name: bg ? "Вкъщи, в брой" : "At home, in cash" },
    { id: "account", name: bg ? "По сметка без срок" : "In an instant-access account" },
    { id: "deposit", name: bg ? "На едногодишни депозити" : "In one-year deposits" },
  ] as const;
  const real = (id: (typeof places)[number]["id"]) => paths[id].at(-1)! / paths.deflator.at(-1)!;
  const change = (real(place) - 1) * 100;

  return (
    <div className="space-y-14">
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-14">
      <div className="space-y-5">
        <Field label={bg ? "Колко сте имали" : "How much you had"} value={text} onChange={setText} prefix="€" />
        <label className="block space-y-1.5">
          <span className="block text-sm font-semibold">{bg ? "В началото на коя година" : "At the start of which year"}</span>
          <select value={year} onChange={(e) => setYear(e.target.value)} className="field rounded-lg px-3 py-2.5 font-bold">
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-sm font-semibold">{bg ? "Къде са стояли" : "Where you kept it"}</legend>
          {places.map((p) => (
            <label key={p.id} className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 transition-colors ${place === p.id ? "border-ink bg-surface-2" : "border-line hover:bg-surface-2"}`}>
              <span className="flex items-center gap-3 font-semibold">
                <input type="radio" name="place" checked={place === p.id} onChange={() => setPlace(p.id)} className="size-4 accent-[var(--ink)]" />
                {p.name}
              </span>
              <b className={`tabular-nums ${toneText(real(p.id) - 1)}`}>{fmtPct((real(p.id) - 1) * 100, lang)}</b>
            </label>
          ))}
        </fieldset>
        <p className="t-small text-ink-muted">{bg ? "Процентите са след инфлацията: с колко повече или по-малко купуват парите днес." : "The percentages are after inflation: how much more or less the money buys today."}</p>
      </div>
      <div className="min-w-0 space-y-6">
        <div aria-live="polite" className="space-y-3">
          {sum === null ? (
            <p className="t-h1">{bg ? "Въведете сума." : "Enter an amount."}</p>
          ) : (
            <>
              <p className="t-h2 text-balance">{bg ? `Днес парите ви купуват колкото през ${formatPeriod(from, lang)} са купували` : `Today your money buys what this much bought in ${formatPeriod(from, lang)}`}</p>
              <p className={`t-display ${toneText(Math.abs(change) < 0.05 ? 0 : change)}`}>€{fmt(sum * real(place), lang)}</p>
              <p className="measure text-lg">
                {bg
                  ? `Имате €${fmt(sum * paths[place].at(-1)!, lang)}, а за да купувате същото, ви трябват €${fmt(sum * paths.deflator.at(-1)!, lang)}. Цените са се променили с ${fmtPct((paths.deflator.at(-1)! - 1) * 100, lang)}.`
                  : `You have €${fmt(sum * paths[place].at(-1)!, lang)}, but to buy the same you need €${fmt(sum * paths.deflator.at(-1)!, lang)}. Prices changed by ${fmtPct((paths.deflator.at(-1)! - 1) * 100, lang)}.`}
              </p>
            </>
          )}
        </div>
        {sum !== null && <Share lang={lang} card={savingsCard(lang, { place, year, real: { cash: (real("cash") - 1) * 100, account: (real("account") - 1) * 100, deposit: (real("deposit") - 1) * 100 } })} />}
        {history.length > 1 && (
          <div>
            <p className="t-small mb-2 flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
              <span className="flex items-center gap-2"><i className="block h-[3px] w-5 rounded bg-ink" /> {bg ? `какво купуват парите, в цени от ${formatPeriod(from, lang)}` : `what the money buys, in ${formatPeriod(from, lang)} prices`}</span>
              <span className="flex items-center gap-2"><i className="block w-5 border-t-2 border-dashed border-series-2" /> {flat!.name}</span>
            </p>
            <ForecastChart lang={lang} history={history} unit="€" decimals={0} height={280} labels={labels} reference={flat} />
          </div>
        )}
      </div>
    </div>
    {sum !== null && <SavingsEurope lang={lang} europe={europe} year={year} place={place} sum={sum} here={{ prices: paths.deflator.at(-1)!, cash: 1, account: paths.account.at(-1)!, deposit: paths.deposit.at(-1)! }} />}
    </div>
  );
}

type Place = "cash" | "account" | "deposit";
/** The same sum in a bank of another euro-area country, against that country's prices. */
function SavingsEurope({ lang, europe, year, place, sum, here }: { lang: Locale; europe: SavingsAbroad; year: string; place: Place; sum: number; /** growth of prices and of €1 in Bulgaria */ here: Record<Place | "prices", number> }) {
  const bg = lang === "bg";
  const [picked, setPicked] = useState<Picked>("EA");
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const known = europe.flatMap(({ code, years }) => {
    const y = years[year];
    return y && y.account !== null && y.deposit !== null ? [{ code, prices: y.prices, cash: 1, account: y.account, deposit: y.deposit }] : [];
  });
  const real = (x: Record<Place | "prices", number>) => (sum * x[place]) / x.prices;
  const c = known.find((x) => x.code === picked);
  const where = c && inPlace(c.code, lang);
  const kept = { cash: bg ? "вкъщи, в брой" : "at home, in cash", account: bg ? "по сметка без срок" : "in an instant-access account", deposit: bg ? "на едногодишни депозити" : "in one-year deposits" }[place];
  const rows = known.map((x) => ({ code: x.code, v: real(x) }));
  const better = rows.filter((r) => !isAverage(r.code) && r.v > real(here)).length;
  if (!known.length) return null;
  return (
    <section className="space-y-8 border-t border-line pt-10">
      <EuropePicker
        lang={lang}
        codes={known.map((x) => x.code)}
        picked={picked}
        onPick={setPicked}
        title={bg ? "Същите пари в друга държава" : "The same money in another country"}
        hint={bg ? "Само държавите с евро: за другите няма сравними данни за лихвите. Парите се олихвяват с лихвите там и се сравняват с цените там." : "Euro countries only: there are no comparable interest rates for the others. The money earns the rates there and is set against prices there."}
      />
      {picked === "ALL" && (
        <EuropeRanking
          lang={lang}
          title={bg ? `В ${better} от другите ${rows.filter((r) => !isAverage(r.code)).length} държави парите са запазили повече от стойността си` : `In ${better} of the ${rows.filter((r) => !isAverage(r.code)).length} other countries the money kept more of its value`}
          text={bg ? `Толкова купуват днес ${eur(sum)} от началото на ${year} г., държани ${kept}.` : `This is what ${eur(sum)} from the start of ${year} buys today, kept ${kept}.`}
          rows={rows}
          mine={real(here)}
          me={bg ? "България" : "Bulgaria"}
          show={eur}
          onPick={setPicked}
        />
      )}
      {c && (
        <EuropeCards
          cards={[
            {
              title: bg ? `Парите ви ${where}` : `Your money ${where}`,
              big: eur(real(c)),
              text: bg
                ? `Толкова биха купували днес ${eur(sum)} от началото на ${year} г., държани ${kept}. В България купуват колкото ${eur(real(here))}.`
                : `That is what ${eur(sum)} from the start of ${year} would buy today, kept ${kept}. In Bulgaria it buys ${eur(real(here))}.`,
            },
            {
              title: bg ? `Цените ${where}` : `Prices ${where}`,
              big: fmtPct((c.prices - 1) * 100, lang),
              text: bg ? `С толкова са се променили за това време. В България промяната е ${fmtPct((here.prices - 1) * 100, lang)}.` : `That is how much they changed over this time. In Bulgaria the change is ${fmtPct((here.prices - 1) * 100, lang)}.`,
            },
            {
              title: bg ? `Депозитите ${where}` : `Deposits ${where}`,
              big: eur(sum * c.deposit),
              text: bg
                ? `Толкова щяха да станат ${eur(sum)} на едногодишни депозити, преди да отчетем цените. В България щяха да са ${eur(sum * here.deposit)}. По сметка без срок: ${eur(sum * c.account)} там и ${eur(sum * here.account)} у нас.`
                : `That is what ${eur(sum)} in one-year deposits would have become, before prices. In Bulgaria it would be ${eur(sum * here.deposit)}. In an instant-access account: ${eur(sum * c.account)} there and ${eur(sum * here.account)} here.`,
            },
          ]}
        />
      )}
    </section>
  );
}
