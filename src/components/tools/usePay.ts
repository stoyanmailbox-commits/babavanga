"use client";
import { useCallback, useEffect, useState } from "react";
import { gross, net } from "@/lib/pay";

const KEY = "bv-pay";
export type PayMode = "gross" | "net";

/** The pay the reader typed, kept in this browser tab only so it follows them between pages. */
export function usePay(initial: number) {
  const [text, setText] = useState(String(Math.round(initial)));
  const [mode, setMode] = useState<PayMode>("gross");
  /** false while the opening example is on screen, so it is never passed off as the reader's own */
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { text: string; mode: PayMode } | null;
      if (!saved) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable once mounted
      setText(saved.text);
      setMode(saved.mode === "net" ? "net" : "gross");
      setTouched(true);
    } catch {}
  }, []);
  const save = (t: string, m: PayMode) => {
    setText(t);
    setMode(m);
    setTouched(true);
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ text: t, mode: m }));
    } catch {}
  };
  const n = Number(text.replace(",", "."));
  const amount = text.trim() !== "" && Number.isFinite(n) && n > 0 ? (mode === "net" ? gross(n) : n) : null;
  const setGross = useCallback(
    (v: number) => save(String(Math.round(mode === "net" ? net(v) : v)), mode),
    [mode],
  );
  /** switching keeps the salary the same and shows its other face */
  const switchTo = (m: PayMode) => {
    if (m === mode) return;
    save(amount === null ? text : String(Math.round(m === "net" ? net(amount) : amount)), m);
  };
  return { text, setText: (t: string) => save(t, mode), mode, switchTo, amount, setGross, touched };
}
