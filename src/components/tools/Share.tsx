"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import type { ResultCard } from "@/lib/share";
import { drawPicture } from "@/lib/share-picture";

type Picture = { file: File; url: string };
/** Whether this device can hand a picture to other apps. */
const canSend = (file: File) => typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

/**
 * Passes a result on as a picture or a link. Everything that goes out is shown in the panel first;
 * what may be on it is decided in src/lib/share.ts.
 */
export function Share({ lang, card }: { lang: Locale; card: ResultCard }) {
  const bg = lang === "bg";
  const dialog = useRef<HTMLDialogElement>(null), titleId = useId();
  const [picture, setPicture] = useState<Picture | "drawing" | "failed">("drawing");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  /** counts openings, so a slow drawing never lands in a later one */
  const turn = useRef(0);
  const url = typeof picture === "object" ? picture.url : null;
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  // drawn when the panel opens: Safari refuses to share if the picture is still being made after the tap
  const open = async () => {
    const mine = ++turn.current;
    setNote("");
    setPicture("drawing");
    setLink(`${location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${lang}/tools/${card.tool}/${card.hash ? `#${card.hash}` : ""}`);
    dialog.current?.showModal();
    try {
      const file = new File([await drawPicture(card, bg ? "А вие?" : "And you?")], `vangababa-${card.tool}.png`, { type: "image/png" });
      if (mine === turn.current) setPicture({ file, url: URL.createObjectURL(file) });
    } catch {
      if (mine === turn.current) setPicture("failed");
    }
  };
  const send = async () => {
    if (typeof picture !== "object") return;
    setNote("");
    try {
      // the link goes inside the message: many apps drop it when it comes beside a picture
      await navigator.share({ files: [picture.file], text: `${card.text} ${link}` });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setNote(bg ? "Не се получи. Запазете картинката или копирайте линка." : "That did not work. Save the picture or copy the link.");
    }
  };
  // browsers inside other apps often ignore a download without saying so
  const saved = () => {
    if (matchMedia("(pointer: coarse)").matches) setNote(bg ? "Ако картинката не се запази, задръжте пръст върху нея." : "If the picture is not saved, press and hold it.");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote(bg ? "Линкът е копиран." : "Link copied.");
    } catch {
      setNote(bg ? "Не се получи. Маркирайте линка и го копирайте." : "That did not work. Select the link and copy it.");
    }
  };

  const sends = typeof picture === "object" && canSend(picture.file);
  const button = "flex-1 basis-32 whitespace-nowrap rounded-full px-4 py-2.5 text-center text-sm font-bold transition-colors";
  const strong = `${button} bg-ink text-bg`, plain = `${button} border border-line hover:bg-surface-2`;
  return (
    <>
      <button type="button" onClick={open} aria-haspopup="dialog" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-bg transition-transform hover:-translate-y-0.5">
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M8 10V1.8M4.8 4.6 8 1.5l3.2 3.1M3 8v6h10V8" /></svg>
        {bg ? "Споделете" : "Share"}
      </button>
      {/* a click on the dialog itself, not on what is inside it, is a click on the backdrop */}
      <dialog ref={dialog} aria-labelledby={titleId} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()} className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(26rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl bg-bg text-ink shadow-2xl backdrop:bg-black/60">
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <h2 id={titleId} className="text-lg font-bold">{bg ? "Споделете резултата" : "Share the result"}</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label={bg ? "Затворете" : "Close"} className="-m-1 grid size-10 place-items-center rounded-full text-2xl leading-none hover:bg-surface-2">×</button>
          </div>
          <div className="mx-auto grid aspect-4/5 max-h-[56dvh] max-w-full place-items-center overflow-hidden rounded-xl bg-surface-2 text-sm text-ink-muted">
            {typeof picture === "object" ? (
              // eslint-disable-next-line @next/next/no-img-element -- made in the browser
              <img src={picture.url} alt={[card.title, card.over, card.big, card.line].filter(Boolean).join(" ")} className="size-full object-contain" />
            ) : picture === "failed" ? (bg ? "Картинката не се получи. Можете да копирате линка." : "The picture could not be made. You can still copy the link.") : null}
          </div>
          <p className="t-small break-words text-ink-muted">{sends && `${card.text} `}<span className="select-all">{link}</span></p>
          <div className="flex flex-wrap gap-2">
            {sends && <button type="button" onClick={send} className={strong}>{bg ? "Изпратете" : "Send"}</button>}
            {typeof picture === "object" && <a href={picture.url} download={picture.file.name} onClick={saved} className={sends ? plain : strong}>{bg ? "Запазете" : "Save picture"}</a>}
            <button type="button" onClick={copy} className={plain}>{bg ? "Копирайте линка" : "Copy link"}</button>
          </div>
          <p className="t-small min-h-5 font-semibold" role="status">{note}</p>
        </div>
      </dialog>
    </>
  );
}
