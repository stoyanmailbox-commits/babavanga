"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Topic navigation. On phones it scrolls sideways: the edges fade when there is
 * more to see, and the current topic is scrolled into view.
 */
export function SiteNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (active) el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    const update = () => setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [path]);

  const fade = `linear-gradient(to right, ${edges.left ? "transparent, black 2.5rem" : "black, black"}, ${edges.right ? "black calc(100% - 2.5rem), transparent" : "black, black"})`;

  return (
    <nav
      ref={nav}
      aria-label="Topics"
      className="relative mx-auto w-full max-w-6xl overflow-x-auto px-5 sm:px-8 [scrollbar-width:none]"
      style={{ maskImage: fade, WebkitMaskImage: fade }}
    >
      <ul className="flex w-max min-w-full gap-1 whitespace-nowrap border-b border-line pb-2 text-sm">
        {items.map((it) => {
          const active = path === it.href || path?.startsWith(it.href) && it.href.split("/").filter(Boolean).length > 1;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-3 py-1.5 font-semibold transition-colors ${active ? "bg-ink text-bg" : "text-ink-muted hover:bg-surface-2 hover:text-ink"}`}
              >
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
