"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Topic navigation; scrolls sideways on phones. */
export function SiteNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Topics" className="mx-auto w-full max-w-6xl overflow-x-auto px-5 sm:px-8 [scrollbar-width:none]">
      <ul className="flex gap-1 whitespace-nowrap border-b border-line pb-2 text-sm">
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
