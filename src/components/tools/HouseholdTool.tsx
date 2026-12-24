"use client";
import { useMemo, useState } from "react";
import { fmt } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { shareBelow, valueAt, type Points } from "@/lib/pay";
import { householdCard } from "@/lib/share";
import { Bars } from "../Bars";
import { Flag } from "../Flag";
import type { IncomeAbroad } from "@/lib/abroad";
import { EU_AVERAGE, against, inPlace, placeName } from "@/lib/europe";
import { EuropeCards, EuropeRanking, type Picked } from "./Europe";
import { Field } from "./Field";
import { MoneyPicker } from "./PayEurope";
import { Share } from "./Share";

/** OECD-modified scale, the one behind the official figures. */
const scale = (adults: number, kids: number) => 1 + 0.5 * (adults - 1) + 0.3 * kids;

export function HouseholdTool({ lang, points, income: typical, europe }: { lang: Locale; europe: IncomeAbroad[]; /** two typical take-home pays */ income: number; points: Points }) {
  const bg = lang === "bg";
  const [text, setText] = useState(String(typical));
  /** false while the opening example is on screen */
  const [own, setOwn] = useState(false);
  const typed = (v: string) => {
    setText(v);
    setOwn(true);
  };
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(1);
  const [picked, setPicked] = useState<Picked>(EU_AVERAGE);
  const [real, setReal] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const pick = (p: Picked) => {
    setPicked(p);
    setActive(null);
  };
  /** a month's income of one person living alone at a place in the line there */
  const there = (c: IncomeAbroad, at: number) => (valueAt(c.points, at) / 12) * (real ? c.worth : 1);
  const lines = useMemo(() => {
    const drawn = picked === "ALL" ? europe : europe.filter((c) => c.code === picked);
    return drawn.map((c) => ({
      id: picked === "ALL" ? c.code : "one",
      main: picked !== "ALL" || c.code === EU_AVERAGE,
      bead: picked === "ALL" ? { icon: <Flag code={c.code} className="size-full" />, name: placeName(c.code, lang) } : undefined,
      values: Array.from({ length: 100 }, (_, i) => (valueAt(c.points, (i + 0.5) / 100) / 12) * (real ? c.worth : 1)),
    }));
  }, [europe, picked, real, lang]);
  const values = useMemo(() => Array.from({ length: 100 }, (_, i) => valueAt(points, (i + 0.5) / 100) / 12), [points]);
  const n = Number(text.replace(",", "."));
  const income = text.trim() !== "" && Number.isFinite(n) && n > 0 ? n : null;
  const s = scale(adults, kids);
  const share = income === null ? null : shareBelow(points, (income * 12) / s);
  const you = share === null ? null : Math.max(0, Math.min(99, Math.floor(share * 100)));
  // official poverty line: 60% of the median
  const median = valueAt(points, 0.5) / 12, line = median * 0.6;
  const step = (label: string, v: number, set: (v: number) => void, min: number) => (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm font-semibold">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" disabled={v <= min} onClick={() => set(v - 1)} aria-label={`${label}: ${bg ? "по-малко" : "fewer"}`} className="grid size-10 place-items-center rounded-full border border-line text-xl font-bold transition-colors hover:bg-surface-2 disabled:opacity-35">−</button>
        <output className="w-6 text-center text-xl font-extrabold">{v}</output>
        <button type="button" disabled={v >= 10} onClick={() => set(v + 1)} aria-label={`${label}: ${bg ? "повече" : "more"}`} className="grid size-10 place-items-center rounded-full border border-line text-xl font-bold transition-colors hover:bg-surface-2 disabled:opacity-35">+</button>
      </span>
    </div>
  );
  return (
    <div className="space-y-10">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-end lg:gap-14">
        <div className="space-y-5">
          <Field label={bg ? "Всички доходи на дома за месец, чисто (нето)" : "Everything the household takes home in a month"} value={text} onChange={typed} prefix="€" />
          {step(bg ? "Хора над 14 години" : "People aged 14 and over", adults, setAdults, 1)}
          {step(bg ? "Деца до 14 години" : "Children under 14", kids, setKids, 0)}
        </div>
        <div className="space-y-5">
        <div className="space-y-3" aria-live="polite">
          <p className="t-h1 text-balance">
            {you === null || share === null
              ? bg ? "Въведете дохода на дома." : "Enter the household's income."
              : share < 0.01
                ? bg ? "Домът ви е сред най-бедния 1% в България." : "Your household is among the poorest 1% in Bulgaria."
                : share >= 0.99
                  ? bg ? "Домът ви е сред най-заможния 1% в България." : "Your household is among the best-off 1% in Bulgaria."
                  : bg ? `Живеете по-добре от ${you} от всеки сто души.` : `You are better off than ${you} of every hundred people.`}
          </p>
          {income !== null && (
            <p className="measure text-lg">
              {bg
                ? `Доходът ви се равнява на €${fmt(income / s, lang)} на месец за човек, който живее сам. Медианният доход е €${fmt(median, lang)}: половината хора живеят с повече, половината с по-малко.`
                : `Your income equals €${fmt(income / s, lang)} a month for someone living alone. The median income is €${fmt(median, lang)}: half the people live on more, half on less.`}
              {income / s < line && (bg ? ` Това е под линията на бедност от €${fmt(line, lang)}.` : ` That is below the poverty line of €${fmt(line, lang)}.`)}
            </p>
          )}
        </div>
        {you !== null && <Share lang={lang} card={householdCard(lang, own ? you : null)} />}
        </div>
      </div>
      <MoneyPicker lang={lang} codes={europe.map((c) => c.code)} picked={picked} onPick={pick} real={real} onReal={setReal} />
      <Bars
        values={values}
        lines={lines}
        active={active}
        onActive={setActive}
        peakWord={bg ? "най-заможните" : "best off"}
        readLine={(id, i) => {
          const c = europe.find((x) => x.code === (id === "one" ? picked : id));
          return c ? <span className="flex items-center gap-1.5"><Flag code={c.code} className="size-4" />{placeName(c.code, lang)}: €{fmt(there(c, i === you && share !== null ? share : (i + 0.5) / 100), lang)}</span> : null;
        }}
        you={you}
        onPick={(i) => typed(String(Math.round(values[i] * s)))}
        read={(i) => `${i === you ? (bg ? "Вие: " : "You: ") : ""}€${fmt(i === you && income !== null ? income / s : values[i], lang)}`}
        marks={[
          { at: shareBelow(points, line * 12), label: bg ? "линия на бедност" : "poverty line" },
          { at: 0.5 - 1e-9, label: bg ? "медианен доход" : "median income", wide: true },
          { at: 1, label: bg ? "най-заможните" : "best off" },
        ]}
        height={picked ? 360 : 240}
        label={bg ? "Сто души, подредени по доход на домакинството" : "A hundred people lined up by household income"}
      />
      <p className="t-small measure text-ink-muted">
        {bg ? "Всяка лента е един от 100 души в България, от най-бедния към най-заможния. Сумите са за човек, който живее сам." : "Each bar is one of 100 people in Bulgaria, from the poorest to the best off. Amounts are for someone living alone."}
        {picked === "ALL" && (bg ? " Всяка линия е друга държава, а синята е средното за ЕС." : " Each line is another country, and the blue one is the EU average.")}
        {picked && picked !== "ALL" && (bg ? ` Синята линия показва 100 души ${inPlace(picked, lang)}.` : ` The blue line shows 100 people ${inPlace(picked, lang)}.`)}
      </p>
      {picked && income !== null && share !== null && (
        <HouseholdEurope lang={lang} europe={europe} picked={picked} onPick={pick} onPoint={setActive} income={income} share={share} size={s} poor={line * s} real={real} />
      )}
    </div>
  );
}

/** The same household elsewhere. Amounts are for a household of the reader's size. */
function HouseholdEurope({ lang, europe, picked, onPick, onPoint, income, share, size, poor, real }: { lang: Locale; europe: IncomeAbroad[]; picked: string; onPick: (p: Picked) => void; onPoint: (code: string | null) => void; income: number; share: number; size: number; /** the Bulgarian poverty line for this household */ poor: number; real: boolean }) {
  const bg = lang === "bg";
  const eur = (v: number) => `€${fmt(v, lang)}`;
  const at = (c: IncomeAbroad) => (valueAt(c.points, share) / 12) * size;
  if (picked === "ALL") {
    const rows = europe.map((c) => ({ code: c.code, v: at(c) * (real ? c.worth : 1) }));
    const others = europe.length - 1, richer = rows.filter((r) => r.code !== EU_AVERAGE && r.v > income).length;
    return (
      <EuropeRanking
        lang={lang}
        title={richer === others
          ? bg ? `Във всички други ${others} държави дом като вашия има повече пари` : `In all ${others} other countries a household like yours has more money`
          : bg ? `В ${richer} от другите ${others} държави дом като вашия има повече пари` : `In ${richer} of the ${others} other countries a household like yours has more money`}
        text={bg
          ? `Толкова има на месец дом със същия брой хора и на същото място между бедните и богатите${real ? ", превърнато по нашите цени" : ""}.`
          : `This is the monthly income of a household of the same size, in the same position between poor and rich${real ? ", converted to our prices" : ""}.`}
        rows={rows}
        mine={income}
        me={bg ? "Вашият дом" : "Your household"}
        show={eur}
        onPick={onPick}
        onPoint={onPoint}
      />
    );
  }
  const c = europe.find((x) => x.code === picked)!;
  const place = inPlace(picked, lang), same = at(c), line = (valueAt(c.points, 0.5) / 12) * 0.6 * size;
  const below = (v: number) => Math.min(99, Math.floor(shareBelow(c.points, (v * 12) / size) * 100));
  const plain = below(income), fair = below(income / c.worth);
  return (
    <EuropeCards
      cards={[
        {
          title: bg ? `Дом като вашия ${place}` : `A household like yours ${place}`,
          big: eur(same),
          text: bg
            ? `Толкова на месец има дом със същия брой хора и на същото място между бедните и богатите: ${against(lang, same / income, "повече", "по-малко", "колкото вас")}. С тези пари там се купува толкова, колкото с ${eur(same * c.worth)} у нас.`
            : `That is the monthly income of a household of the same size, in the same position between poor and rich: ${against(lang, same / income, "more", "less", "the same as yours")}. There it buys what ${eur(same * c.worth)} buys here.`,
        },
        {
          title: bg ? `С вашите ${eur(income)} ${place}` : `With your ${eur(income)} ${place}`,
          big: plain < 1 ? (bg ? "сред най-бедните" : "among the poorest") : bg ? `${plain} от 100` : `${plain} of 100`,
          text: bg
            ? `${plain < 1 ? "Почти всички там живеят с повече." : "Толкова души там живеят с по-малко."} За да си купувате същото като тук, ви трябват ${eur(income / c.worth)}. ${fair < 1 ? "И с тях бихте били сред най-бедните." : `С тях бихте живели по-добре от ${fair} от 100 души.`}`
            : `${plain < 1 ? "Almost everyone there lives on more." : "That is how many people there live on less."} To buy the same things as here you would need ${eur(income / c.worth)}. ${fair < 1 ? "Even that would put you among the poorest." : `With that you would be better off than ${fair} of 100 people.`}`,
        },
        {
          title: bg ? `Линията на бедност ${place}` : `The poverty line ${place}`,
          big: eur(line),
          text: bg
            ? `Под тази сума дом с вашия брой хора се смята за беден. В България границата е ${eur(poor)}. ${income < line ? "С вашия доход там бихте били под нея." : "С вашия доход и там сте над нея."}`
            : `A household of your size with less than this counts as poor. In Bulgaria the line is ${eur(poor)}. ${income < line ? "Your income would be below it there." : "Your income is above it there too."}`,
        },
      ]}
    />
  );
}
