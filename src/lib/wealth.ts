/**
 * Where a person's net worth sits among people of their age in Bulgaria.
 *
 * Nobody has surveyed wealth by age in Bulgaria. What is known is the average per adult. How far people
 * are spread around it, and how it changes with age, is taken from the countries in the euro area's
 * household wealth survey where, as in Bulgaria, at least 85% of households own their home.
 */
import { shareBelow, type Points } from "./pay";

export const AGES = ["16-34", "35-44", "45-54", "55-64", "65-74", "75+"] as const;
export type Peer = { mean: number; /** 10th to 90th percentile */ deciles: number[]; ageMedians: number[] };

const middle = (v: number[]) => Math.exp(v.reduce((a, x) => a + Math.log(x), 0) / v.length);

/** Spread and age pattern shared by the surveyed countries, each measured against its own median. */
function pattern(peers: Peer[]) {
  const over = (f: (p: Peer) => number) => middle(peers.map((p) => f(p) / p.deciles[4]));
  return { mean: over((p) => p.mean), deciles: peers[0].deciles.map((_, i) => over((p) => p.deciles[i])), ages: AGES.map((_, i) => over((p) => p.ageMedians[i])) };
}

/** Points of the distribution for each age, in the unit of `mean`. */
export function wealthPoints(peers: Peer[], mean: number): { all: Points; ages: Points[] } {
  const p = pattern(peers), median = mean / p.mean;
  const at = (level: number): Points => p.deciles.map((d, i) => ({ share: (i + 1) / 10, value: d * median * level }));
  return { all: at(1), ages: p.ages.map(at) };
}

/** The method tried on each surveyed country as if it had no survey: average distance, in %, from the medians by age really found there. */
export function checkWealth(peers: Peer[]): number {
  const off = peers.flatMap((own, i) => {
    const guess = wealthPoints(peers.filter((_, j) => j !== i), own.mean);
    return guess.ages.map((a, k) => Math.abs(a[4].value / own.ageMedians[k] - 1));
  });
  return (off.reduce((a, b) => a + b, 0) / off.length) * 100;
}

/** People of a hundred with less, 0–99. */
export const wealthRank = (points: Points, net: number) => Math.max(0, Math.min(99, Math.floor(shareBelow(points, net) * 100)));

/** How many of the amounts (lowest first) are below `mine`. */
export const countBelow = (sorted: number[], mine: number) => sorted.filter((v) => v < mine).length;

const STEPS = [10, 50, 100, 500, 1000, 5000, 10_000, 50_000, 100_000, 500_000];
/** Money drawn as squares: what one square is worth so that the larger pile stays under 200. */
export const squareWorth = (largest: number) => STEPS.find((s) => largest / s <= 200) ?? STEPS.at(-1)!;

/** Months of saving `monthly` until `mine` reaches `theirs`. */
export const monthsToCatch = (mine: number, theirs: number, monthly: number) => (theirs <= mine ? 0 : monthly > 0 ? Math.ceil((theirs - mine) / monthly) : Infinity);

/** €; property at today's prices */
export type Holdings = { home: number; money: number; other: number; debts: number };
export const netWorth = (h: Holdings) => h.home + h.money + h.other - h.debts;
export type Official = {
  group: "top" | "minister" | "leader" | "mayor"; name: string; role: string; date: string; url: string;
  own: Holdings;
  /** the household: everything less debts, and money alone */
  family: number; familyMoney: number;
  /** date of the last filing that lists everything; null when none was found */
  since: string | null;
  companies: number; twice?: boolean;
};
/** lowest first; `partial`: how many have no full filing in the register */
export type Group = { all: number[]; money: number[]; partial: number };
export type WealthData = { ages: Points[]; medians: number[]; mean: number; year: string; /** the other estimate of the average, as a multiple of ours */ times: number; people: Official[]; groups: Record<"mp" | "mayor" | "mep", Group>; register: { url: string; year: string } };
