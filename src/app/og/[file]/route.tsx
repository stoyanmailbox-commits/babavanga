import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { shareCard, shareImage } from "@/lib/og";
import { allPages } from "@/lib/seo";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => allPages().map((p) => ({ file: shareImage(p.lang, p.path) }));

/** The site's own typeface. Image rendering needs TrueType, which Google serves when no browser is named. */
let fonts: Promise<{ name: string; data: ArrayBuffer; weight: 600 | 800; style: "normal" }[]> | null = null;
const loadFonts = () =>
  (fonts ??= (async () => {
    const get = async (url: string) => {
      for (let i = 0; ; i++) {
        try {
          const r = await fetch(url, { cache: "force-cache" });
          if (!r.ok) throw new Error(`${url}: ${r.status}`);
          return r;
        } catch (e) {
          if (i === 3) throw e;
          await new Promise((done) => setTimeout(done, 1000 * 2 ** i));
        }
      }
    };
    return Promise.all(
      ([600, 800] as const).map(async (weight) => {
        const css = await (await get(`https://fonts.googleapis.com/css2?family=Noto+Sans:wght@${weight}`)).text();
        const url = /url\((https:[^)]+\.ttf)\)/.exec(css)?.[1];
        if (!url) throw new Error("no TrueType Noto Sans from Google Fonts");
        return { name: "Noto Sans", data: await (await get(url)).arrayBuffer(), weight, style: "normal" as const };
      }),
    );
  })());

const mark = `data:image/svg+xml;base64,${fs.readFileSync(path.join(process.cwd(), "public", "brand", "mark-dark-transparent.svg")).toString("base64")}`;

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const page = allPages().find((p) => shareImage(p.lang, p.path) === file)!;
  const { title, big, label } = shareCard(page.lang, page.path);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#14263c", color: "#fff7e8", padding: "64px 72px", fontFamily: "Noto Sans", fontWeight: 800 }}>
        <div style={{ display: "flex", fontSize: big ? 58 : 84, lineHeight: 1.15, letterSpacing: "-0.02em" }}>{title}</div>
        {big && (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: big.length > 11 ? 112 : 168, lineHeight: 1.05, letterSpacing: "-0.03em" }}>{big}</div>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 600, color: "#a9c3d4", marginTop: 8 }}>{label}</div>
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", fontSize: 34, fontWeight: 600 }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
          <img src={mark} height={72} style={{ marginRight: 20 }} />
          vangababa.eu
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await loadFonts() },
  );
}
