// Shared by the build (cards.ts) and the browser (TopicCards.tsx): no file access here.
import type { GroupId } from "./topics";
import type { Polarity } from "@/components/tone";

export type Card = {
  slug: string;
  group: GroupId;
  title: string;
  question: string;
  label: string;
  mode: "change" | "level";
  good: Polarity;
  /** rates change in percentage points */
  points: boolean;
  perYear: number;
  obs: [string, number][];
  latest: string;
  /** how to print any value of the series */
  show: { prefix: string; suffix: string; divide: number; decimals: number };
  /** small print: where it is likely heading in a year, if we forecast it */
  forecast: string | null;
};

/** Change over a number of years, from the same period then to now; null when the data start later. */
export function changeOver(obs: [string, number][], years: number, points: boolean): { from: string; to: string; change: number } | null {
  const last = obs.at(-1)!;
  const from = `${Number(last[0].slice(0, 4)) - years}${last[0].slice(4)}`;
  const b = obs.find(([p]) => p === from);
  if (!b || b[1] === 0) return null;
  return { from, to: last[0], change: points ? last[1] - b[1] : (last[1] / b[1] - 1) * 100 };
}
