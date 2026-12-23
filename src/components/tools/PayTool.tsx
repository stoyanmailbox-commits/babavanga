"use client";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { fmt, periodWords } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { net, shareBelow, valueAt } from "@/lib/pay";
import type { PayData, Payload } from "@/lib/tools";
import { EU, EU_AVERAGE, inPlace, seen } from "@/lib/europe";
import { Bars } from "../Bars";
import { Flag } from "../Flag";
import { Share } from "./Share";
import type { Picked } from "./Europe";
import { EuropeResult, MoneyPicker } from "./PayEurope";
import { usePay } from "./usePay";

/** Workers in a hundred who earn less, 0–99. */
const rank = (share: number) => Math.max(0, Math.min(99, Math.floor(share * 100)));

/** Enter your pay, see yourself among a hundred workers lined up from lowest to highest paid. */
export function PayTool({ lang, data, full = false }: { lang: Locale; data: PayData; full?: boolean }) {
  const bg = lang === "bg";
  const { text, setText, mode, switchTo, amount, setGross, touched } = usePay(data.typical);
  const [picked, setPicked] = useState<Picked>(full ? EU_AVERAGE : null);
  const [real, setReal] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const pick = (p: Picked) => {
    setPicked(p);
    setActive(null);
  };
  const payId = useId();
  const values = useMemo(() => Array.from({ length: 100 }, (_, i) => valueAt(data.points, (i + 0.5) / 100)), [data.points]);
  const share = amount === null ? null : shareBelow(data.points, amount);
  const you = share === null ? null : rank(share);
  const median = valueAt(data.points, 0.5), avgAt = shareBelow(data.points, data.average);
  const show = (v: number) => (mode === "net" ? net(v) : v);
  const eur = (v: number) => `€${fmt(show(v), lang)}`;
  // the bars stay in the reader's own units, so a country's line is drawn on the same scale
  const bars = useMemo(() => (mode === "net" ? values.map((v) => net(v)) : values), [values, mode]);
  const lines = useMemo(() => {
    const drawn = picked === null ? [] : picked === "ALL" ? data.europe : data.europe.filter((c) => c.code === picked);
    return drawn.map((c) => ({ id: picked === "ALL" ? c.code : "one", main: picked !== "ALL" || c.code === EU_AVERAGE, bead: picked === "ALL" ? { icon: <Flag code={c.code} className="size-full" />, name: EU[c.code][lang] } : undefined, values: Array.from({ length: 100 }, (_, i) => seen(c, valueAt(c.points, (i + 0.5) / 100), mode, real)) }));
  }, [data.europe, picked, mode, real, lang]);
  /** a line's label: on the reader's own bar the exact place, elsewhere the middle of the bar */
  const lineLabel = (id: string, i: number) => {
    const c = data.europe.find((x) => x.code === (id === "one" ? picked : id));
    if (!c) return null;
    const v = seen(c, valueAt(c.points, i === you && share !== null ? share : (i + 0.5) / 100), mode, real);
    return <span className="flex items-center gap-1.5"><Flag code={c.code} className="size-4" />{EU[c.code][lang]}: €{fmt(v, lang)}</span>;
  };

  const verdict =
    share === null || amount === null
      ? bg ? "Въведете заплатата си, за да видите къде сте." : "Enter your pay to see where you are."
      : amount < data.minWage * 0.995
        ? bg ? "Под минималната заплата за пълен работен ден. Вероятно работите на непълно време." : "Below the minimum wage for full-time work. You probably work part-time."
        : share < 0.1
          ? bg ? "Вие сте сред 10-те най-ниско платени от 100 работещи." : "You are among the 10 lowest paid of 100 workers."
          : share >= 0.99
            ? bg ? "Получавате повече от 99 от 100 работещи." : "You earn more than 99 of 100 workers."
            : bg ? `Получавате повече от ${you} от 100 работещи.` : `You earn more than ${you} of 100 workers.`;

  const presets = [
    { v: data.minWage, name: bg ? "Минимална" : "Minimum" },
    { v: median, name: bg ? "Типична" : "Typical" },
    { v: data.average, name: bg ? "Средна" : "Average" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor={payId} className="block text-sm font-semibold">{bg ? "Месечната ви заплата" : "Your monthly pay"}</label>
            <div className="flex items-stretch gap-3">
              <label className="field field-strong flex min-w-0 flex-1 cursor-text items-center rounded-xl px-4">
                <span className="text-2xl font-extrabold text-ink-muted" aria-hidden>€</span>
                <input id={payId} inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, ""))} className="w-full min-w-0 bg-transparent px-2 py-2.5 text-3xl font-extrabold tracking-tight outline-none" />
              </label>
              <div className="flex shrink-0 flex-col gap-0.5 rounded-xl bg-surface-2 p-1" role="group" aria-label={bg ? "Бруто или нето" : "Gross or take-home"}>
                {(["gross", "net"] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => switchTo(m)} className={`flex-1 rounded-lg px-3 text-sm font-semibold transition-colors ${mode === m ? "bg-ink text-bg" : "text-ink-muted hover:text-ink"}`}>
                    {m === "gross" ? (bg ? "Бруто" : "Gross") : bg ? "Чисто (нето)" : "Take-home"}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
            {presets.map((p) => (
              <button key={p.name} type="button" onClick={() => setGross(p.v)} className="rounded-sm underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-ink">
                {p.name}: {eur(p.v)}
              </button>
            ))}
          </p>
        </div>
        <div className="space-y-4">
          <p className="t-h1 text-balance" aria-live="polite">{verdict}</p>
          <Share
            lang={lang}
            tool="pay"
            text={
              touched && you !== null && you >= 10
                ? bg ? `Получавам повече от ${you} от 100 работещи в България. А вие?` : `I earn more than ${you} of 100 workers in Bulgaria. And you?`
                : bg ? "Колко хора в България получават по-малко от вас?" : "How many people in Bulgaria earn less than you?"
            }
          />
        </div>
      </div>

      {/* above the chart: what a tap changes is right below it, and the buttons stay put when the chart grows */}
      <MoneyPicker lang={lang} codes={data.europe.map((c) => c.code)} picked={picked} onPick={pick} real={real} onReal={setReal} />

      <Bars
        values={bars}
        lines={lines}
        readLine={lineLabel}
        active={active}
        onActive={setActive}
        peakWord={bg ? "най-високо" : "highest"}
        you={you}
        onPick={(i) => setGross(values[i])}
        read={(i) => (i === you && amount !== null ? `${bg ? "Вие" : "You"}: ${eur(amount)}` : eur(values[i]))}
        marks={[
          { at: 0, label: bg ? "най-ниско" : "lowest" },
          { at: 0.5, label: bg ? "типична" : "typical", wide: true },
          { at: avgAt, label: bg ? "средна" : "average" },
          { at: 1, label: bg ? "най-високо" : "highest" },
        ]}
        height={(full ? 260 : 210) + (picked ? 120 : 0)}
        label={bg ? "Сто работещи, подредени по заплата от най-ниската към най-високата" : "A hundred workers lined up by pay, from lowest to highest"}
      />
      <div className="measure t-small space-y-2 text-ink-muted">
        <p>
          {bg
            ? "Всяка лента е един от 100 работещи в България, подредени от най-ниската към най-високата заплата. Вашата е под надписа „Вие“."
            : "Each bar is one of 100 workers in Bulgaria, lined up from the lowest pay to the highest. Yours is under the word “You”."}
          {picked === "ALL" && (bg ? " Всяка линия показва 100 работещи в друга държава, а синята е средното за ЕС." : " Each line shows 100 workers in another country, and the blue one is the EU average.")}
          {picked && picked !== "ALL" && (bg ? ` Синята линия показва 100 работещи ${inPlace(picked, lang)}.` : ` The blue line shows 100 workers ${inPlace(picked, lang)}.`)}
        </p>
        <p>
          {bg
            ? `Типичната заплата (${eur(median)}) е точно по средата: половината хора получават повече, половината по-малко. Средната (${eur(data.average)}) е по-висока, защото малко хора с много големи заплати я вдигат.`
            : `The typical wage (${eur(median)}) is exactly in the middle: half the people earn more, half earn less. The average (${eur(data.average)}) is higher because a few people with very large salaries pull it up.`}
        </p>
      </div>

      {picked && amount !== null && share !== null && <EuropeResult lang={lang} countries={data.europe} picked={picked} onPick={pick} onPoint={setActive} amount={amount} share={share} average={data.average} mode={mode} real={real} />}

      {full ? (
        <Details lang={lang} data={data} amount={amount} share={share} show={show} />
      ) : (
        <p className="t-small text-ink-muted">
          {bg
            ? `Сумите са приблизителни, за ${periodWords(data.period, lang)} Заплатата, която въвеждате, не се изпраща никъде. `
            : `The figures are estimates for ${periodWords(data.period, lang)}. The pay you enter is not sent anywhere. `}
          <Link href={`/${lang}/tools/pay/`} className="font-semibold text-ink underline underline-offset-2">
            {bg ? "Сравнете се с хора от вашия бранш, област и образование" : "Compare with people in your sector, district and education"}
          </Link>
        </p>
      )}
    </div>
  );
}

function Details({ lang, data, amount, share, show }: { lang: Locale; data: PayData; amount: number | null; share: number | null; show: (v: number) => number }) {
  const bg = lang === "bg";
  const eur = (v: number) => `€${fmt(show(v), lang)}`;
  const more = (v: number) => fmt(Math.ceil(show(v) - show(amount ?? 0)), lang);
  const [sector, setSector] = useState(data.sectors[0].code);
  const [district, setDistrict] = useState(data.districts.find((d) => d.code === "BG411")?.code ?? data.districts[0].code);
  const [edu, setEdu] = useState("ED3_4");
  const steps = [0.1, 0.25, 0.5, 0.75, 0.9, 0.99].map((s) => ({ s, v: valueAt(data.points, s) }));
  const next = share === null || amount === null ? null : steps.find((x) => x.s > share && x.s > 0.1);
  const pick = (label: string, list: Payload[], value: string, set: (v: string) => void) => {
    const g = list.find((x) => x.code === value)!;
    const p = amount === null ? null : Math.round((amount / g.value - 1) * 100);
    const max = Math.max(amount ?? 0, g.value);
    return (
      <div className="space-y-2">
        <label className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="w-28 text-sm text-ink-muted">{label}</span>
          <select value={value} onChange={(e) => set(e.target.value)} className="min-w-0 max-w-full flex-1 field rounded-lg px-3 py-2 font-bold">
            {list.map((x) => <option key={x.code} value={x.code}>{x.name}</option>)}
          </select>
        </label>
        <div className="relative h-3 rounded-full bg-surface-2" aria-hidden>
          <span className="absolute inset-y-0 left-0 rounded-full bg-mist transition-[width] duration-300" style={{ width: `${((g.value / max) * 100).toFixed(2)}%` }} />
          {amount !== null && <span className="absolute -inset-y-1 w-1 rounded bg-ink transition-[left] duration-300" style={{ left: `calc(${((amount / max) * 100).toFixed(2)}% - 4px)` }} />}
        </div>
        <p className="flex justify-between gap-4 text-sm">
          <span className="text-ink-muted">{bg ? "средна заплата" : "average wage"} {eur(g.value)}</span>
          {p !== null && (
            <b className={p === 0 ? "" : p > 0 ? "text-good" : "text-bad"}>
              {p === 0 ? (bg ? "получавате колкото средната" : "you earn the average") : p > 0 ? (bg ? `получавате с ${p}% повече` : `you earn ${p}% more`) : bg ? `получавате с ${-p}% по-малко` : `you earn ${-p}% less`}
            </b>
          )}
        </p>
      </div>
    );
  };
  return (
    <div className="space-y-12">
      <div className="grid grid-cols-1 gap-12 border-t border-line pt-10 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-7">
          <h2 className="t-h2">{bg ? "Сравнете се с хора като вас" : "Compare with people like you"}</h2>
          {pick(bg ? "Бранш" : "Sector", data.sectors, sector, setSector)}
          {pick(bg ? "Област" : "District", data.districts, district, setDistrict)}
          {pick(bg ? "Образование" : "Education", data.groups.education, edu, setEdu)}
          <p className="t-small text-ink-muted">
            {bg ? "Лентата показва средната заплата в групата, а чертичката показва вашата. Ако сте малко под средната, това е обичайно: повечето хора са под нея." : "The bar shows the group's average wage, the small mark shows yours. Being a little below average is normal: most people are."}
          </p>
        </div>
        <div className="space-y-5">
          <h2 className="t-h2">{bg ? "Колко трябва да получавате" : "How much you would need to earn"}</h2>
          <p className="text-ink-muted">{bg ? "За да е заплатата ви по-висока от тази на:" : "For your pay to be higher than that of:"}</p>
          <table className="w-full text-left">
            <tbody>
              {[...steps].reverse().map((x) => {
                const passed = amount !== null && amount >= x.v;
                return (
                  <tr key={x.s} className="border-b border-line">
                    <th scope="row" className="py-2.5 pr-4 text-sm font-semibold">
                      {bg ? `${Math.round(x.s * 100)} от 100 работещи` : `${Math.round(x.s * 100)} of 100 workers`}
                    </th>
                    <td className="py-2.5 text-right font-extrabold tabular-nums">{eur(x.v)}</td>
                    <td className="w-28 py-2.5 text-right text-sm">{amount === null ? "" : passed ? <span className="text-good">{bg ? "вече сте там" : "you are there"}</span> : <span className="text-ink-muted">{bg ? "още" : "another"} €{more(x.v)}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {next && amount !== null && (
            <p className="measure">
              {bg ? `С още €${more(next.v)} на месец ще получавате повече от ${Math.round(next.s * 100)} от 100 работещи.` : `With another €${more(next.v)} a month you would earn more than ${Math.round(next.s * 100)} of 100 workers.`}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
