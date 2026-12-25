# babavanga.

Official statistics on Bulgaria, laid out clearly: 24 topics from housing to
health, plus tools that show readers where they stand (pay percentile, taxes, raise against
inflation, own inflation, savings, home loan, retirement date, district, household income,
birth year, wealth by age and next to politicians). Measured figures lead; a forecast with
honest error bars supports them where one makes sense. The name is a wink at Баба Ванга.

**Colour rule:** ink = measured data, gold = forecast only, green = a change for the
better, red = a change for the worse (`src/components/tone.ts`).

**Copy rule:** taglines and headlines do not name НСИ; sources are credited under each chart.

## How it works

```
NSI, Eurostat, ECB (BNB)  ──► scripts/ingest (GitHub Actions, weekdays) ──► data/series/*.json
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
- **Outlooks** (`src/lib/outlook.ts`, `src/lib/panel.ts`): house prices and the
  mortgage rate pool several models with equal weight, including evidence from
  some twenty other European markets, and are cut into scenarios with
  probabilities. The pool is scored as a pool, next to a naive benchmark.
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
| `src/lib/topics.ts` | The topics: questions, headline figures, sections |
| `src/lib/tools.ts`, `pay.ts`, `tax.ts`, `basket.ts`, `savings.ts`, `loan.ts`, `retire.ts`, `wealth.ts` | Data and maths behind the tools |
| `scripts/ingest/` | Source adapters and runner |
| `scripts/declarations/` | What officials declared, valued at today's prices, run by hand once a year (`npm run declarations`) |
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

## Moving to Cloudflare

`.github/workflows/cloudflare.yml` tests and builds every pull request. Once Cloudflare is
connected it also gives each pull request a preview link and publishes `main`. GitHub Pages
keeps working alongside it until it is switched off.

1. In Cloudflare, create an API token with the "Edit Cloudflare Workers" permission, limited
   to the one account.
2. In GitHub, Settings → Secrets and variables → Actions, add the secrets
   `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. Add the variable `CLOUDFLARE_ENABLED` = `true`, then run the "Cloudflare" workflow on
   `main` once. That first run creates the site; previews work after it.
4. With a domain: add it to Cloudflare, point its nameservers there, add it to
   `wrangler.jsonc` as `"routes": [{ "pattern": "example.bg", "custom_domain": true }]`,
   and set the variable `SITE_URL` to `https://example.bg/`.
5. When the review is finished, set the variable `ALLOW_INDEXING` to `true`. Only the
   domain opens to search engines; `workers.dev` addresses always stay `noindex`.
6. Set `PAGES_ENABLED` to `false` and unpublish GitHub Pages, so there is one public copy.

7. In Google Search Console, add a **Domain** property and confirm it with the TXT record it
   gives you (Cloudflare → DNS). Then, under Sitemaps, submit `https://example.bg/sitemap.xml`.

**Once a year, by hand:** when the new minimum wage is published in the State Gazette, add it to
`DECREED` in `src/lib/minwage.ts`. The page and its search title move to the new year by themselves.

**Share images** (`src/app/og`) are drawn during the build, one per page, with the page's latest figure.
They need Google Fonts to be reachable, as does the site's own typeface.

**Search texts** live in `src/lib/seo.ts`. A new topic or tool needs a title there and its next
steps in `src/lib/next.ts`; the build and `tests/seo.test.ts` fail without them.

**Who may crawl** (`src/app/robots.ts`): search engines, link previews and assistants that cite their source;
everyone else is asked to stay out. The terms are in `src/app/[lang]/terms`. In Cloudflare, keep the
"Search" and "Training" crawler policies on Allow: blocking training there can also block Googlebot.

**Open pages survive a publish:** each live publish also carries the script and style files of
the last 10 releases (`scripts/keep-previous-assets.sh`), so a page loaded before it keeps working.

**Undo a bad release:** `npx wrangler rollback`, or Deployments in the Cloudflare dashboard.
The next deploy replaces it, so revert the change in git too.

**Try it locally:** `npm run build && npm run preview:cloudflare`.
