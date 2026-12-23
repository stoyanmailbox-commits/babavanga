"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { ToolSlug } from "@/lib/tools";

/**
 * Sends a tool on to someone else. `text` holds the result as a rank or a percentage, never the
 * amount typed in, and is shown next to the button so the reader sees exactly what goes out.
 */
export function Share({ lang, tool, text }: { lang: Locale; tool: ToolSlug; text: string }) {
  const bg = lang === "bg";
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(t);
  }, [state]);
  const share = async () => {
    const url = `${location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${lang}/tools/${tool}/`;
    // phones have a proper share sheet; on a computer a copied link is quicker
    if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // closed by the reader
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setState("copied");
    } catch {
      setState("failed");
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" onClick={share} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5">
        <span aria-live="polite">
          {state === "copied" ? (bg ? "Копирано" : "Copied") : state === "failed" ? (bg ? "Не се получи" : "That did not work") : bg ? "Споделете" : "Share"}
        </span>
      </button>
      <span className="t-small min-w-0 flex-1 basis-56 text-ink-muted">{bg ? `„${text}“` : `“${text}”`}</span>
    </div>
  );
}
