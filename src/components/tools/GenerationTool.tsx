"use client";
import { useState } from "react";
import { fmt } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { Bars } from "../Bars";
import { Share } from "./Share";
import { Flag } from "../Flag";
import type { AgesAbroad } from "@/lib/abroad";
import { EU_AVERAGE, inPlace, placeName } from "@/lib/europe";
import { EuropeCards, EuropePicker, EuropeRanking, type Picked } from "./Europe";

export function GenerationTool({ lang, year, people, births, left, lifeYear, europe }: { lang: Locale; europe: AgesAbroad; year: number; people: number[]; births: Record<string, number>; left: number[]; lifeYear: string }) {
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
  const [picked, setPicked] = useState<Picked>(EU_AVERAGE);
  // with every country picked only the EU is drawn: 27 crossing lines cannot be told apart
  const drawn = europe.countries.find((c) => c.code === (picked === "ALL" ? EU_AVERAGE : picked));
  // the other country's ages, as if it had as many people as Bulgaria
  const line = drawn?.per.map((v) => (v * total) / 1e5).reverse();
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
      <EuropePicker
        lang={lang}
        codes={europe.countries.map((c) => c.code)}
        picked={picked}
        onPick={setPicked}
        hint={drawn && (bg ? `Синята линия показва колко души от всяка година щеше да има у нас, ако възрастите бяха разпределени като ${inPlace(drawn.code, lang)}.` : `The blue line shows how many people of each birth year we would have if ages were spread as ${inPlace(drawn.code, lang)}.`)}
      />
      <Bars
        values={values}
        lines={drawn && line ? [{ id: "one", values: line, main: true }] : []}
        peaks
        readLine={(_, i) => drawn && line && <span className="flex items-center gap-1.5"><Flag code={drawn.code} className="size-4" />{placeName(drawn.code, lang)}: {n(line[i])}</span>}
        you={born - min}
        onPick={(i) => setBorn(min + i)}
        read={(i) => `${min + i}: ${n(values[i])}`}
        dim="none"
        marks={[1950, 1974, 2000].map((y) => ({ at: (y - min + 0.5) / 100, label: String(y) }))}
        height={240}
        label={bg ? "Колко души от всяка година на раждане живеят в България" : "How many people of each birth year live in Bulgaria"}
      />
      {picked && <GenerationEurope lang={lang} europe={europe} picked={picked} onPick={setPicked} born={born} age={age} people={people} />}
      <dl className="grid gap-x-10 gap-y-8 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-4 [&>div]:flex [&>div]:flex-col-reverse [&>div]:justify-end">
        {then ? stat(n(then), bg ? `деца са родени в България през ${born} г.` : `children were born in Bulgaria in ${born}`) : stat("–", bg ? `Броят на родените е известен от ${first} г. насам.` : `Birth counts are available from ${first}.`)}
        {stat(n(now), bg ? `души от вашия випуск живеят тук на 1 януари ${year} г.` : `people of your birth year lived here on 1 January ${year}`)}
        {stay !== null && stat(`${fmt(stay, lang)}%`, bg ? "е това спрямо родените. Другите са заминали или починали, а други са дошли." : "is that against those born. Others left or died, and some moved in.")}
        {left[age] !== undefined && stat(fmt(left[age], lang, 1), bg ? `години живот остават средно на човек на вашата възраст (по данни за ${lifeYear} г.)` : `years of life are left on average at your age (${lifeYear} data)`)}
      </dl>
    </div>
  );
}

/** How the reader's birth year sits in another country. */
function GenerationEurope({ lang, europe, picked, onPick, born, age, people }: { lang: Locale; europe: AgesAbroad; picked: string; onPick: (p: Picked) => void; born: number; age: number; people: number[] }) {
  const bg = lang === "bg";
  const total = people.reduce((a, b) => a + b, 0);
  const home = people.slice(0, 100).map((v) => (v / total) * 1e5);
  const pct = (v: number) => `${fmt(v, lang)}%`;
  const younger = (per: number[]) => per.slice(0, age).reduce((a, b) => a + b, 0) / 1000;
  // those aged 100 and over are not in the list: counted from the other side
  const old = (per: number[]) => 100 - per.slice(0, 65).reduce((a, b) => a + b, 0) / 1000;
  if (picked === "ALL") {
    const rows = europe.countries.map((c) => ({ code: c.code, v: younger(c.per) }));
    const more = rows.filter((r) => r.code !== EU_AVERAGE && r.v > younger(home)).length;
    return (
      <EuropeRanking
        lang={lang}
        title={bg ? `В ${more} от другите ${rows.length - 1} държави повече хора са по-млади от вас` : `In ${more} of the ${rows.length - 1} other countries more people are younger than you`}
        text={bg ? `Каква част от хората във всяка държава са родени след ${born} г.` : `The share of people in each country born after ${born}.`}
        rows={rows}
        mine={younger(home)}
        me={bg ? "България" : "Bulgaria"}
        show={pct}
        onPick={onPick}
      />
    );
  }
  const c = europe.countries.find((x) => x.code === picked)!;
  const place = inPlace(picked, lang);
  return (
    <EuropeCards
      cards={[
        {
          title: bg ? `По-млади от вас ${place}` : `Younger than you ${place}`,
          big: pct(younger(c.per)),
          text: bg ? `Толкова от хората там са родени след ${born} г. В България са ${pct(younger(home))}.` : `That share of people there were born after ${born}. In Bulgaria it is ${pct(younger(home))}.`,
        },
        {
          title: bg ? `Вашият випуск ${place}` : `Your birth year ${place}`,
          big: bg ? `${fmt(c.per[age] / 10, lang)} от 10 000` : `${fmt(c.per[age] / 10, lang)} of 10,000`,
          text: bg
            ? `Толкова от всеки 10 000 души там са родени през ${born} г., общо ${fmt((c.per[age] * c.total) / 1e5, lang)} души. В България са ${fmt(home[age] / 10, lang)} от 10 000.`
            : `That many of every 10,000 people there were born in ${born}, ${fmt((c.per[age] * c.total) / 1e5, lang)} in all. In Bulgaria it is ${fmt(home[age] / 10, lang)} of 10,000.`,
        },
        {
          title: bg ? `На 65 и повече години ${place}` : `Aged 65 and over ${place}`,
          big: bg ? `${fmt(old(c.per), lang)} от 100` : `${fmt(old(c.per), lang)} of 100`,
          text: bg ? `Толкова от хората там са на възраст за пенсия или близо до нея. В България са ${fmt(old(home), lang)} от 100.` : `That many people there are at or near retirement age. In Bulgaria it is ${fmt(old(home), lang)} of 100.`,
        },
      ]}
    />
  );
}
