"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type NavGroup = { title: string; items: { href: string; label: string }[] };

/** One row: the topics open in a panel, grouped by theme; tools and methodology are plain links. */
export function SiteNav({ label, groups, links }: { label: string; groups: NavGroup[]; links: { href: string; label: string }[] }) {
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path; // moving to another page closes the panel
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenOn(null);
      button.current?.focus();
    };
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpenOn(null);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
    };
  }, [open]);

  const here = (href: string) => path === href || path === href.replace(/\/$/, "");
  const inTopics = groups.some((g) => g.items.some((i) => here(i.href)));
  const pill = (on: boolean) => `rounded-full px-3 py-1.5 font-semibold max-[359px]:px-2 transition-colors ${on ? "bg-ink text-bg" : "text-ink-muted hover:bg-surface-2 hover:text-ink"}`;
  return (
    <nav ref={root} aria-label={label} className="relative z-20 mx-auto w-full max-w-6xl px-5 text-sm sm:px-8">
      <ul className="flex flex-wrap items-center gap-1 border-b border-line pb-2">
        <li>
          <button ref={button} type="button" aria-expanded={open} aria-controls="topic-menu" onClick={() => setOpenOn(open ? null : path)} className={`flex items-center gap-1.5 ${pill(inTopics || open)}`}>
            {label}
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${open ? "rotate-180" : ""}`} aria-hidden><path d="m2 4 4 4 4-4" /></svg>
          </button>
        </li>
        {links.map((l) => {
          const on = here(l.href) || (l.href.endsWith("/tools/") && !!path?.startsWith(l.href));
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={here(l.href) ? "page" : undefined} className={`block ${pill(on)}`}>{l.label}</Link>
            </li>
          );
        })}
      </ul>
      <div id="topic-menu" hidden={!open} className="absolute inset-x-5 top-full mt-2 max-h-[75dvh] overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-[0_12px_40px_rgb(20_38_60/0.18)] sm:inset-x-8 sm:p-7">
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-1.5 text-ink-muted">{g.title}</p>
              <ul>
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} aria-current={here(i.href) ? "page" : undefined} onClick={() => setOpenOn(null)} className={`-mx-2 block rounded-lg px-2 py-1.5 text-base font-bold hover:bg-surface-2 ${here(i.href) ? "bg-surface-2" : ""}`}>
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </nav>
  );
}
