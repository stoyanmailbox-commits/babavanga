// Build-time data for the topic cards: one measured series per topic, ready to draw.
import { getSeries } from "./data";
import type { Obs } from "./forecast";
import { periodsPerYear } from "./forecast";
import { fmt } from "./format";
import type { Locale } from "./i18n";
import type { Topic } from "./topics";
import type { Card } from "./cards-shared";
import { polarity } from "@/components/tone";

/** Rolling total of the last twelve months; months with a gap in the window are skipped. */
export function rolling12(obs: Obs[]): Obs[] {
  const out: Obs[] = [];
  for (let i = 11; i < obs.length; i++) {
    const w = obs.slice(i - 11, i + 1);
    const [y0, m0] = w[0].period.split("-").map(Number), [y1, m1] = w[11].period.split("-").map(Number);
    if ((y1 - y0) * 12 + m1 - m0 === 11) out.push({ period: w[11].period, value: w.reduce((a, o) => a + o.value, 0) });
  }
  return out;
}

const YEARS = 21;

export function headline(t: Topic, lang: Locale) {
  const h = t.headline;
  const s = getSeries(h.series);
  if (!s) throw new Error(`missing series ${h.series}: run npm run ingest`);
  const obs = h.sum12 ? rolling12(s.observations) : s.observations;
  const show = (v: number) => `${h.prefix ?? ""}${fmt(v / (h.divide ?? 1), lang, h.decimals ?? 0)}${h.suffix?.[lang] ?? ""}`;
  return { s, obs, show };
}

export function card(t: Topic, lang: Locale): Card {
  const h = t.headline;
  const { s, obs, show } = headline(t, lang);
  const k = periodsPerYear(s.freq);
  const end = s.forecast?.points.at(-1);
  const inAYear = end && !h.sum12 && (s.forecastYears ?? 1) === 1;
  return {
    slug: t.slug,
    group: t.group,
    title: t.title[lang],
    question: t.question[lang],
    label: h.label[lang],
    mode: h.mode,
    good: polarity(s.id),
    points: s.kind === "rate",
    perYear: k,
    obs: obs.slice(-(YEARS * k + 1)).map((o) => [o.period, Number(o.value.toPrecision(6))]),
    latest: show(obs.at(-1)!.value),
    show: { prefix: h.prefix ?? "", suffix: h.suffix?.[lang] ?? "", divide: h.divide ?? 1, decimals: h.decimals ?? 0 },
    forecast: inAYear ? (h.mode === "change" ? `${s.forecast!.medianChangePct > 0 ? "+" : "−"}${fmt(Math.abs(s.forecast!.medianChangePct), lang, 1)}%` : show(end.p50)) : null,
  };
}
