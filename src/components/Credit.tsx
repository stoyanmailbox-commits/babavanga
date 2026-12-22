import { Fragment } from "react";
import { getSeries } from "@/lib/data";
import { formatPeriod } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type { Series } from "@/lib/series";

const Link = ({ source, lang }: { source: Series["source"]; lang: Locale }) => (
  <>
    <a href={source.url} className="underline decoration-line underline-offset-2 hover:text-ink" target="_blank" rel="noreferrer">
      {source.name[lang]}
    </a>
    {source.dataset ? ` (${source.dataset})` : ""}
  </>
);

/** Who published one or more series, read from the data itself, so it stays right when a series switches source. */
export function Credit({ of, lang }: { of: (Series | string)[]; lang: Locale }) {
  const list = of.map((x) => {
    const s = typeof x === "string" ? getSeries(x) : x;
    if (!s) throw new Error(`missing series ${x}: run npm run ingest`);
    return s;
  });
  const main = [...new Map(list.map((s) => [s.source.url + s.source.dataset, s.source])).values()];
  const earlier = [...new Map(list.flatMap((s) => (s.earlier ? [[s.earlier.before + s.earlier.source.dataset, s.earlier] as const] : []))).values()];
  return (
    <>
      {main.map((source, i) => (
        <Fragment key={source.url}>
          {i > 0 && ", "}
          <Link source={source} lang={lang} />
        </Fragment>
      ))}
      {earlier.map((e) => (
        <Fragment key={e.before + e.source.dataset}>
          {lang === "bg" ? `; преди ${formatPeriod(e.before, lang)}: ` : `; before ${formatPeriod(e.before, lang)}: `}
          <Link source={e.source} lang={lang} />
        </Fragment>
      ))}
    </>
  );
}
