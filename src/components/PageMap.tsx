"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

type Stop = { el: HTMLElement; label: string; kind: "top" | "section" | "forecast" };
type Mark = { label: string; forecast: boolean };

/**
 * Reads the page as it stands: headings and forecasts, in order. Called again before every
 * jump, because picking a city or a period replaces the chart elements.
 */
function readStops(top: string): Stop[] {
  const stops: Stop[] = [];
  let heading = "";
  for (const el of document.querySelectorAll<HTMLElement>("main :is(h1, h2, h3, [data-forecast])")) {
    if (el.dataset.forecast !== undefined) {
      stops.push({ el, label: heading, kind: "forecast" });
      continue;
    }
    heading = el.textContent ?? "";
    if (el.tagName === "H1") stops.push({ el, label: top, kind: "top" });
    // headings inside a tool belong to the tool, not to the page
    else if (el.tagName === "H2" && el.parentElement?.matches("main, section")) stops.push({ el, label: heading, kind: "section" });
  }
  return stops;
}

const isTall = (el: HTMLElement) => el.offsetHeight > window.innerHeight * 0.7;

function go(stop: Stop) {
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  if (stop.kind === "top") window.scrollTo({ top: 0, behavior });
  // a chart lands mid-screen, so its title and figures stay in view above it
  else stop.el.scrollIntoView({ behavior, block: stop.kind === "forecast" && !isTall(stop.el) ? "center" : "start" });
  stop.el.tabIndex = -1;
  stop.el.focus({ preventScroll: true });
}

/** Where you are on a long page, a list of everything on it, and one tap to the next forecast. */
export function PageMap({ lang }: { lang: Locale }) {
  const bg = lang === "bg";
  const top = bg ? "Начало" : "Top";
  const [marks, setMarks] = useState<Mark[]>([]);
  const [at, setAt] = useState(0);
  const [menu, setMenu] = useState<Stop[] | null>(null);
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const open = menu !== null;

  const update = useCallback(() => {
    const line = window.innerHeight * 0.4;
    let now = 0;
    const next: Mark[] = [];
    for (const s of readStops(top)) {
      if (s.kind === "forecast") {
        if (next.length) next[next.length - 1].forecast = true;
        continue;
      }
      if (s.el.getBoundingClientRect().top <= line) now = next.length;
      next.push({ label: s.label, forecast: false });
    }
    setAt(now);
    setMarks((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
  }, [top]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const soon = () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        update();
      }, 80);
    };
    soon();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [update]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(null);
      button.current?.focus();
    };
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setMenu(null);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
    };
  }, [open]);

  const nextForecast = () => {
    setMenu(null);
    const all = readStops(top).filter((s) => s.kind === "forecast");
    const vh = window.innerHeight;
    const atEnd = window.scrollY + vh >= document.documentElement.scrollHeight - 4;
    // 60px of slack: scroll margins leave the forecast we just jumped to a little below the middle
    const ahead = all.find((s) => s.el.getBoundingClientRect().top + Math.min(s.el.offsetHeight, vh * 0.7) / 2 > vh / 2 + 60);
    const target = (atEnd ? undefined : ahead) ?? all[0];
    if (target) go(target);
  };

  if (marks.length < 3) return null;
  return (
    <nav ref={root} aria-label={bg ? "На тази страница" : "On this page"} className="page-map fixed inset-x-4 z-10 text-sm sm:left-auto sm:right-8 sm:w-96">
      {menu && (
        <ul id="page-map-list" className="mb-2 max-h-[60dvh] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-3 shadow-[0_12px_40px_rgb(20_38_60/0.18)]">
          {menu.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => {
                  setMenu(null);
                  go(s);
                }}
                className={`flex w-full items-baseline gap-2.5 rounded-lg px-3 text-left hover:bg-surface-2 ${s.kind === "forecast" ? "py-2 pl-6 text-ink-muted" : "py-2.5 text-base font-bold"}`}
              >
                {s.kind === "forecast" && <span className="forecast-dots shrink-0" aria-hidden><i /><i /><i /></span>}
                <span className="min-w-0">
                  {s.kind === "forecast" && <span className="sr-only">{bg ? "Прогноза: " : "Forecast: "}</span>}
                  {s.label}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex h-13 items-stretch overflow-hidden rounded-full border border-line bg-surface shadow-[0_6px_24px_rgb(20_38_60/0.18)]">
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="page-map-list"
          onClick={() => setMenu(open ? null : readStops(top))}
          className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 rounded-l-full pl-5 pr-3 text-left -outline-offset-2 hover:bg-surface-2"
        >
          <span className="w-full truncate font-bold leading-tight">{marks[at]?.label}</span>
          {/* the trail: one tick per section, filled up to where you are; gold ones hold a forecast */}
          <span className="flex w-full gap-1" aria-hidden>
            {marks.map((m, i) => (
              <i key={i} className={`h-1 rounded-full transition-[flex-grow,opacity] duration-200 ${m.forecast ? "bg-gold" : "bg-ink"} ${i === at ? "grow-[2.5]" : "grow"} ${i <= at ? "" : "opacity-25"}`} />
            ))}
          </span>
        </button>
        {marks.some((m) => m.forecast) && (
          <button type="button" onClick={nextForecast} aria-label={bg ? "Към следващата прогноза" : "Go to the next forecast"} className="flex shrink-0 items-center gap-2 rounded-r-full border-l border-line pl-3.5 pr-5 font-bold text-gold-text -outline-offset-2 hover:bg-surface-2">
            <span className="forecast-dots" aria-hidden><i /><i /><i /></span>
            {bg ? "Прогноза" : "Forecast"}
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 1.5v9M2.5 7 6 10.5 9.5 7" /></svg>
          </button>
        )}
      </div>
    </nav>
  );
}
