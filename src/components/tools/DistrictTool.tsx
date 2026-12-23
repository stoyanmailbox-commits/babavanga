"use client";
import { useEffect, useState } from "react";
import { fmt, fmtPct, ordinal } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { districtCard, readDistrict } from "@/lib/share";
import type { DistrictData } from "@/lib/tools";
import { Share } from "./Share";
import { inPlace, placeName } from "@/lib/europe";
import { Flag } from "../Flag";
import { EuropePicker, type Picked } from "./Europe";

type Metric = DistrictData["metrics"][number];

/** One district on every measure among all 28, with a second one to compare. */
export function DistrictTool({ lang, data }: { lang: Locale; data: DistrictData }) {
  const bg = lang === "bg";
  const [mine, setMine] = useState("BG331");
  const [other, setOther] = useState("BG411");
  const [country, setCountry] = useState<Picked>(null);
  // a link from someone else opens on their district
  useEffect(() => {
    const read = () => {
      const d = readDistrict(location.hash, data.districts.map((x) => x.code));
      if (!d) return;
      setMine(d);
      // the two are never the same
      setOther((o) => (o !== d ? o : d === "BG411" ? "BG331" : "BG411"));
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, [data.districts]);
  const abroad = data.europe.find((c) => c.code === country);
  const name = (code: string) => data.districts.find((d) => d.code === code)!.name;
  const rank = (m: Metric, code: string) => 1 + Object.values(m.values).filter((v) => v > m.values[code]).length;
  const show = (m: Metric, v: number) => (m.format === "change" ? fmtPct(v, lang, 0) : `${m.format === "eur" ? "€" : ""}${fmt(v, lang, m.format === "number" ? 1 : 0)}`);
  const n = data.districts.length;
  const order = data.metrics.map((m) => ({ m, r: rank(m, mine) })).sort((a, b) => a.r - b.r);
  const best = order[0], worst = order.at(-1)!;
  const place = (r: number) => (bg ? `${ordinal(r)} от ${n}` : `${r} of ${n}`);

  const pick = (label: string, value: string, set: (v: string) => void, not: string, color: string, off = false) => (
    <label className="min-w-0 flex-1 basis-56 space-y-1.5">
      <span className="flex items-center gap-2 text-sm font-semibold"><i className={`size-3 rounded-full ${color}`} aria-hidden />{label}</span>
      <select value={value} onChange={(e) => set(e.target.value)} className={`field field-strong w-full rounded-xl px-4 py-2.5 text-xl font-extrabold ${off ? "opacity-55" : ""}`}>
        {data.districts.filter((d) => d.code !== not).map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap gap-5">
        {pick(bg ? "Вашата област" : "Your district", mine, setMine, other, "bg-ink")}
        {pick(bg ? "Сравнете с" : "Compare with", other, (v) => {
          setOther(v);
          setCountry(null);
        }, mine, "bg-series-2", !!abroad)}
      </div>
      <EuropePicker
        lang={lang}
        codes={data.europe.map((c) => c.code)}
        picked={country}
        onPick={setCountry}
        all={false}
        title={bg ? "Или с цяла държава" : "Or with a whole country"}
        hint={abroad && (bg ? `Флагът на всеки ред показва колко е ${inPlace(abroad.code, lang)}. Сумите са в евро, без да отчитаме, че цените са различни.` : `The flag on each row shows the figure ${inPlace(abroad.code, lang)}. Amounts are in euros and do not allow for different prices.`)}
      />
      <p className="t-h2 measure text-balance" aria-live="polite">
        {bg
          ? `${name(mine)} е най-напред по ${best.m.name} (${place(best.r)}) и най-назад по ${worst.m.name} (${place(worst.r)}).`
          : `${name(mine)} does best on ${best.m.name} (${place(best.r)}) and worst on ${worst.m.name} (${place(worst.r)}).`}
      </p>
      <Share lang={lang} card={districtCard(lang, { code: mine, name: name(mine), metric: best.m.name, at: best.r, n })} />
      <ul className="border-t border-line">
        {data.metrics.map((m) => {
          const there = abroad?.values[m.id];
          const all = [...Object.values(m.values), ...(there === undefined ? [] : [there])], lo = Math.min(...all), hi = Math.max(...all);
          const x = (v: number) => `${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%`;
          const cell = (code: string, muted: boolean) => (
            <span className={muted ? "text-ink-muted" : ""}>
              <b className="text-lg tabular-nums">{show(m, m.values[code])}</b>
              <span className="block text-sm text-ink-muted">{place(rank(m, code))}</span>
            </span>
          );
          return (
            <li key={m.id} className="grid grid-cols-2 items-center gap-x-6 gap-y-3 border-b border-line py-5 lg:grid-cols-[16rem_minmax(0,1fr)_7.5rem_7.5rem]">
              <span className="max-lg:col-span-2">
                <b className="block first-letter:uppercase">{m.name}</b>
                <span className="block text-sm text-ink-muted">{m.detail}</span>
              </span>
              <span className="relative mx-2 block h-8 max-lg:col-span-2" aria-hidden>
                <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
                {data.districts.filter((d) => d.code !== mine && (abroad || d.code !== other)).map((d) => (
                  <button key={d.code} type="button" tabIndex={-1} title={`${d.name}: ${show(m, m.values[d.code])}`} onClick={() => setMine(d.code)} className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-mist opacity-60 transition-opacity hover:opacity-100" style={{ left: x(m.values[d.code]) }} />
                ))}
                {(abroad ? [] : [{ c: other, k: "bg-series-2" }]).concat({ c: mine, k: "bg-ink" }).map(({ c, k }) => (
                  <span key={k} title={`${name(c)}: ${show(m, m.values[c])}`} className={`absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg transition-[left] duration-300 ${k}`} style={{ left: x(m.values[c]) }} />
                ))}
                {abroad && there !== undefined && (
                  <span title={`${placeName(abroad.code, lang)}: ${show(m, there)}`} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg p-[2px] transition-[left] duration-300" style={{ left: x(there) }}>
                    <Flag code={abroad.code} className="size-6" />
                  </span>
                )}
              </span>
              {cell(mine, false)}
              {abroad ? (
                <span className="text-ink-muted">
                  <b className="text-lg tabular-nums">{there === undefined ? "–" : show(m, there)}</b>
                  <span className="block text-sm text-ink-muted">{there === undefined ? (bg ? "няма данни" : "no data") : placeName(abroad.code, lang)}</span>
                </span>
              ) : cell(other, true)}
            </li>
          );
        })}
      </ul>
      <p className="t-small text-ink-muted">{bg ? "Всяка точка е една област, от най-ниската стойност вляво до най-високата вдясно. Изберете точка, за да видите тази област." : "Each dot is one district, from the lowest value on the left to the highest on the right. Pick a dot to see that district."}</p>
    </div>
  );
}
