"use client";
import Link from "next/link";
import { useState } from "react";
import { changeOver, type Card } from "@/lib/cards-shared";
import { fmt, fmtPct, formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { GroupId } from "@/lib/topics";
import { toneText } from "./tone";

const SPANS = [1, 5, 10, 20];
const W = 320, H = 84;

/** Every topic as a card; one switch sets how far back all of them look. */
export function TopicCards({ lang, cards, groups }: { lang: Locale; cards: Card[]; groups: { id: GroupId; title: string }[] }) {
  const bg = lang === "bg";
  const [span, setSpan] = useState(5);
  const [group, setGroup] = useState<GroupId | "all">("all");
  const shown = cards.filter((c) => group === "all" || c.group === group);
  const pill = (on: boolean) => `rounded-full px-3 py-1.5 sm:px-3.5 text-sm font-semibold transition-colors ${on ? "bg-ink text-bg" : "text-ink-muted hover:bg-surface-2 hover:text-ink"}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label={bg ? "Област" : "Theme"}>
          <button type="button" aria-pressed={group === "all"} onClick={() => setGroup("all")} className={pill(group === "all")}>{bg ? "Всичко" : "Everything"}</button>
          {groups.map((g) => (
            <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(g.id)} className={pill(group === g.id)}>{g.title}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={bg ? "Назад във времето" : "Look back"}>
          <span className="mr-1 text-sm text-ink-muted">{bg ? "Промяна за" : "Change over"}</span>
          {SPANS.map((y) => (
            <button key={y} type="button" aria-pressed={span === y} onClick={() => setSpan(y)} className={pill(span === y)}>
              {y} {bg ? "г." : y === 1 ? "year" : "yrs"}
            </button>
          ))}
        </div>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => <TopicCard key={c.slug} c={c} span={span} lang={lang} />)}
      </ul>
    </div>
  );
}

function TopicCard({ c, span, lang }: { c: Card; span: number; lang: Locale }) {
  const bg = lang === "bg";
  const [over, setOver] = useState<number | null>(null);
  const last = c.obs.at(-1)!;
  // when the data do not reach that far back, use all of it and say since when
  const firstSame = c.obs.find(([p]) => p.slice(4) === last[0].slice(4))!;
  const years = Math.min(span, Number(last[0].slice(0, 4)) - Number(firstSame[0].slice(0, 4)));
  const ch = changeOver(c.obs, years, c.points);
  const from = ch ? c.obs.findIndex(([p]) => p === ch.from) : 0;
  // one year of yearly data is only two dots: draw five for context
  const start = Math.max(0, Math.min(from, c.obs.length - 1 - (c.perYear === 1 ? 5 : 0)));
  const pts = c.obs.slice(start);
  const lo = Math.min(...pts.map((p) => p[1])), hi = Math.max(...pts.map((p) => p[1]));
  const x = (i: number) => (i / (pts.length - 1)) * W;
  const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo || 1)) * (H - 22);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("");
  const change = ch && (c.points ? `${ch.change > 0 ? "+" : ch.change < 0 ? "−" : ""}${fmt(Math.abs(ch.change), lang, 1)} ${bg ? "п.п." : "pp"}` : fmtPct(ch.change, lang, Math.abs(ch.change) >= 100 ? 0 : 1));
  const tone = toneText(ch?.change, c.good);
  const when = years === span ? (bg ? `за ${years} ${years === 1 ? "година" : "години"}` : `over ${years} ${years === 1 ? "year" : "years"}`) : `${bg ? "от" : "since"} ${formatPeriod(ch?.from ?? firstSame[0], lang)}`;
  const hover = over !== null && pts[over] ? pts[over] : null;
  // an index value means nothing by itself: under the pointer show the change since the start of the line
  const hoverText = hover && `${formatPeriod(hover[0], lang)}: ${c.mode === "change" ? fmtPct((hover[1] / pts[0][1] - 1) * 100, lang) : c.show.prefix + fmt(hover[1] / c.show.divide, lang, c.show.decimals) + c.show.suffix}`;
  return (
    <li>
      <Link href={`/${lang}/${c.slug}/`} className="group flex h-full flex-col overflow-hidden rounded-2xl bg-surface transition-shadow hover:shadow-[0_0_0_2px_var(--ink)]">
        <div className="flex flex-1 flex-col gap-3 p-5 pb-2">
          <div>
            <p className="text-sm text-ink-muted">{c.title}</p>
            <h3 className="text-lg font-bold leading-snug">{c.question}</h3>
          </div>
          <div className="mt-auto">
            <p className={`text-4xl font-extrabold tracking-tight ${c.mode === "change" ? tone : ""}`}>{c.mode === "change" ? change : c.latest}</p>
            <p className="t-small mt-1 text-ink-muted">
              {c.label}, {c.mode === "change" ? when : formatPeriod(last[0], lang)}
            </p>
            <p className="mt-1 min-h-6 text-sm font-bold">
              {c.mode === "level" && change && <span className={tone}>{change} <span className="font-normal text-ink-muted">{when}</span></span>}
            </p>
          </div>
        </div>
        <div
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            setOver(Math.max(0, Math.min(pts.length - 1, Math.round(((e.clientX - r.left) / r.width) * (pts.length - 1)))));
          }}
          onPointerLeave={() => setOver(null)}
          aria-hidden
        >
          <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-20 w-full">
            <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="var(--surface-2)" />
            <path d={line} fill="none" stroke="var(--ink)" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {hover && (
            <span className="hover-in pointer-events-none absolute inset-0">
              <i className="glide absolute inset-y-0 w-px bg-ink-muted/45" style={{ left: `${(x(over!) / W) * 100}%` }} />
              <i className="glide absolute size-[11px] -translate-1/2 rounded-full border-2 border-surface bg-ink" style={{ left: `${(x(over!) / W) * 100}%`, top: `${(y(hover[1]) / H) * 100}%` }} />
            </span>
          )}
          </div>
          <p className="t-small flex min-h-9 items-center gap-2 bg-surface-2 px-5 pb-3 text-ink-muted">
            {hoverText ? (
              <b className="text-ink">{hoverText}</b>
            ) : c.forecast ? (
              <>
                <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
                {bg ? "след година вероятно" : "in a year, likely"} {c.forecast}
              </>
            ) : null}
          </p>
        </div>
      </Link>
    </li>
  );
}
