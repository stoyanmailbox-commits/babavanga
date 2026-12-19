# babavanga. — final logo pack

Statistics and forecasts from nsi.bg data, presented clearly. Baba Vanga is
the gimmick, kept as a hint: she is never the accent, the data is.

## The mark

One continuous line: it starts as a statistics chart with data points, rises
into the arch of a headscarf (mist-blue segment), comes down to the scarf knot,
then leaves as a chart again, ending in three coral forecast dots.
No face, no embroidery, no шевица.

Brand rule for every chart in the product:
**ink line = measured data, coral dots = forecast.**

## Colours

| Name | Hex | Role |
|---|---|---|
| Ink | `#14263C` | Line, text, dark background |
| Mist | `#A9C3D4` | Scarf segment, secondary |
| Coral | `#F04E30` | Forecast dots, full stop |
| Paper | `#F6F1E7` | Light background |
| Cream | `#FFF7E8` | Line/text on ink |

Tokens: `brand-tokens.css`, `brand-tokens.json`.

## Files

- `svg/logo-horizontal-light-transparent.svg` / `-dark-transparent` — main
  lockups for headers and any background (transparent, true vector,
  wordmark outlined, no font needed)
- `svg/logo-horizontal-light.svg` / `-dark` / `-light-en` — same lockups on
  an opaque paper/ink background, for cards and social use
- `svg/logo-stacked-light-transparent.svg` / `-dark-transparent`, plus opaque
  `svg/logo-stacked-light.svg` / `-dark`, `svg/wordmark-*`
- `svg/mark.svg` transparent (ink), `mark-dark-transparent` (cream),
  `mark-on-paper`, `mark-dark`, `mark-mono-*`
- `svg/icon-paper.svg`, `icon-ink.svg` — app icons; PNGs in `png/`
- `web/` — favicon ICO/SVG/PNG, Apple/Android/maskable icons, OG image,
  `site.webmanifest`, `head-snippet.html` to paste into `<head>`
- `social/` — profile 1024, OG 1200×630, Facebook/X/LinkedIn covers
- `print/` — vector PDFs
- `brand-sheet.png` — overview

## Usage

- In a header use the `-transparent` lockups so the logo blends with the
  theme background; light on paper/off-white, dark on ink or any deep navy. Coral only for
  forecast and the full stop, never for measured data.
- Clear space: height of the knot on all sides. Minimum horizontal logo
  width 140 px; below that use the icon.
- Do not add a face, pattern or embroidery to the mark, do not recolour
  the mist segment, and never imply NSI endorsement. Credit NSI source
  and reference period under every figure.
- UI type: Inter or Noto Sans, tabular numbers.

Regenerate everything with `build_final.py` (geometry in `mark.py`).
