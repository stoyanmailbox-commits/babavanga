"use client";
import { useState } from "react";
import { fmt } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { Bars } from "../Bars";
import { Share } from "./Share";

export function GenerationTool({ lang, year, people, births, left, lifeYear }: { lang: Locale; year: number; people: number[]; births: Record<string, number>; left: number[]; lifeYear: string }) {
  const bg = lang === "bg";
  const max = year - 1; // youngest full birth year on 1 January
  const min = max - 99;
  const [born, setBorn] = useState(1985);
  const age = max - born; // full years on 1 January
  const total = people.reduce((a, b) => a + b, 0);
  const now = people[age];
  const younger = people.slice(0, age).reduce((a, b) => a + b, 0);
  const then = births[String(born)];
  const first = Object.keys(births).sort()[0];
  const stay = then ? (now / then) * 100 : null;
  const n = (v: number) => fmt(v, lang);
  // oldest on the left, so time runs the usual way; the open group of 100+ is left out
  const values = people.slice(0, 100).reverse();
  const stat = (big: string, text: string) => (
    <div>
      <dt className="measure text-ink-muted">{text}</dt>
      <dd className="t-figure mb-1.5">{big}</dd>
    </div>
  );
  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
        <label className="space-y-1.5">
          <span className="block text-sm font-semibold">{bg ? "Година на раждане" : "Birth year"}</span>
          <select value={born} onChange={(e) => setBorn(Number(e.target.value))} className="field field-strong rounded-xl px-4 py-2.5 text-3xl font-extrabold">
            {Array.from({ length: 100 }, (_, i) => max - i).map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <p className="t-h2 min-w-0 flex-1 basis-72 text-balance" aria-live="polite">
          {bg ? `${fmt((younger / total) * 100, lang)}% от хората в България са по-млади от вас.` : `${fmt((younger / total) * 100, lang)}% of people in Bulgaria are younger than you.`}
        </p>
      </div>
      <Share lang={lang} tool="generation" text={bg ? `В България днес живеят ${n(now)} души, родени през ${born} г. А от вашия випуск?` : `${n(now)} people born in ${born} live in Bulgaria today. And your birth year?`} />
      <Bars
        values={values}
        you={born - min}
        onPick={(i) => setBorn(min + i)}
        read={(i) => `${min + i}: ${n(values[i])}`}
        dim="none"
        marks={[1950, 1974, 2000].map((y) => ({ at: (y - min + 0.5) / 100, label: String(y) }))}
        height={240}
        label={bg ? "Колко души от всяка година на раждане живеят в България" : "How many people of each birth year live in Bulgaria"}
      />
      <dl className="grid gap-x-10 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4 [&>div]:flex [&>div]:flex-col-reverse [&>div]:justify-end">
        {then ? stat(n(then), bg ? `деца са родени в България през ${born} г.` : `children were born in Bulgaria in ${born}`) : stat("–", bg ? `Броят на родените е известен от ${first} г. насам.` : `Birth counts are available from ${first}.`)}
        {stat(n(now), bg ? `души от вашия випуск живеят тук на 1 януари ${year} г.` : `people of your birth year lived here on 1 January ${year}`)}
        {stay !== null && stat(`${fmt(stay, lang)}%`, bg ? "е това спрямо родените. Другите са заминали или починали, а други са дошли." : "is that against those born. Others left or died, and some moved in.")}
        {left[age] !== undefined && stat(fmt(left[age], lang, 1), bg ? `години живот остават средно на човек на вашата възраст (по данни за ${lifeYear} г.)` : `years of life are left on average at your age (${lifeYear} data)`)}
      </dl>
    </div>
  );
}
