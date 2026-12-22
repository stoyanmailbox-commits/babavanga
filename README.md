# babavanga.

Bulgarian housing, mortgage and construction statistics laid out clearly, with a
one-year forecast for every series. The name is a wink at Баба Ванга; the
forecasts are plain statistics with honest error bars.

**Brand rule:** ink line = measured data, coral dots = forecast.

## How it works

```
Eurostat / ECB (BNB) APIs ──► scripts/ingest (GitHub Actions, weekdays) ──► data/series/*.json
                                                   │                         data/forecasts.json
                                                   └─ commit only if data changed
                                                                     │
Next.js static export (src/) ◄───────────────────────────────────────┘ ──► GitHub Pages (free)
```

- **Data**: `npm run ingest` fetches every source with conditional requests and
  content hashing, writes normalised series to `data/series/`, and recomputes
  forecasts. See [docs/data-sources.md](docs/data-sources.md) for sources,
  release calendars and licensing.
- **Indicator model** (`src/lib/indicators.ts`): tests every other statistic as an
  input to each monthly and quarterly forecast, and uses them only where they
  lowered past error.
- **Forecasts** (`src/lib/forecast.ts`): log damped-trend Holt + drift ensemble,
  bootstrap uncertainty bands, calibrated and scored by a rolling-origin backtest
  that the site publishes.
- **Site**: Next.js 16 static export, Tailwind 4, ECharts (SVG renderer),
  Bulgarian `/bg/` and English `/en/`, light/dark themes.

## Develop

```bash
npm install
npm run ingest      # refresh data (add -- --force to ignore caches)
npm run dev         # http://localhost:3000/bg/
npm test            # forecast engine tests
npm run build       # static site in out/
```

## Layout

| Path | What |
|---|---|
| `src/app/[lang]/` | Pages (BG/EN) |
| `src/components/` | UI and charts |
| `src/lib/` | Forecasting, i18n, formatting, data loading |
| `scripts/ingest/` | Source adapters and runner |
| `scripts/brand/` | Icon generation from the logo geometry |
| `brand/source/` | Original logo pack sources |
| `data/` | Ingested series, forecasts, HTTP cache state |

## Disclaimer

Forecasts are statistical extrapolations, not financial advice. Not affiliated
with NSI, BNB, the ECB or Eurostat.

## Going live on GitHub Pages

1. Settings → Pages → Source: GitHub Actions.
2. Set the repository variable `PAGES_ENABLED` to `true`.
3. Run the "Deploy site" workflow. Later pushes and data updates deploy by themselves.

Pages carry `noindex` until `ALLOW_INDEXING: "true"` is set in the build step.
