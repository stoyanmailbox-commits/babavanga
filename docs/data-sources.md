# Bulgarian housing / mortgage data sources: probe report (checked 2026-12-19)

Downloads are in `/private/tmp/claude-501/s/954754283973/scratchpad/nsi-probe/`. That directory was **not empty** when I started: it already held ecb_*/es_*/js_* files from an earlier probe. I added files to it and executed none of them.

## Key finding: NSI could not be reached from this machine
- Every NSI host (`www.nsi.bg`, `nsi.bg`, `infostat.nsi.bg`) returned **HTTP 429** with `error code: 1027`, which is a Cloudflare rate limit. This held with a browser User-Agent, after a 45-second wait, and through WebFetch. The egress IP is in Bulgaria.
- `data.egov.bg` (the national open-data portal) returned **403 Forbidden** to both the web UI and the API.
- So **no NSI endpoint is VERIFIED**. The NSI details below come from web search results and are marked UNVERIFIED.
- **Expect GitHub Actions runners to hit the same Cloudflare blocking.** Build the pipeline on Eurostat + ECB and treat NSI as optional or manually refreshed.

## 1. Datasets

Eurostat base URL: `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{dataset}?{filters}&format=JSON&lang=EN`
- Returns JSON-stat 2.0, has no key and no auth, and includes an `updated` field.
- Useful filters: `lastTimePeriod=N`, `sinceTimePeriod=`, and repeated dimension params.

ECB base URL: `https://data-api.ecb.europa.eu/service/data/{flow}/{key}?format=csvdata` (or `format=jsondata`)
- Also no key.
- Accepts `lastNObservations=N`.
- Returns `Last-Modified` and `ETag` headers.
- Since Bulgaria joined the euro (2026-01), BNB data is published in ECB datasets.

| # | Dataset | Working call | Format / granularity | History | Latest | Status | Sample (last 3) |
|---|---|---|---|---|---|---|---|
| 1 | **HPI total / new / existing dwellings** (Eurostat) | `prc_hpi_q?geo=BG&unit=I15_Q&purchase=TOTAL&purchase=DW_NEW&purchase=DW_EXST` (other units: `RCH_Q`, `RCH_A`) | JSON-stat, quarterly, national | 2005-Q1 | 2026-Q2 (updated 2026-10-01) | **VERIFIED** | TOTAL 256.71 / 272.63 / 284.80; DW_NEW 233.51 / 244.14 / 255.47; DW_EXST 271.83 / 291.71 / 304.39 (2025Q4–2026Q2, 2015=100) |
| 1b | HPI annual | `prc_hpi_a?geo=BG&unit=I15_A_AVG&purchase=TOTAL` | JSON-stat, annual | 2005 | 2025 | **VERIFIED** | 2024 217.47, 2025 249.23 |
| 1c | HPI (NSI's own release, includes Q3 2026) | NSI press release "Housing price statistics", e.g. `https://www.nsi.bg/en/announcement/housing-price-statistics-9055`; PDF `https://www.nsi.bg/en/file/36370/housing_price_statistics-q1-2026-en.pdf` | PDF/XLS, quarterly | 2005 | Q2 2026; Q3 reportedly due 2026-12-23 | UNVERIFIED (429) | Q1 2026: +6.2% q/q, +14.8% y/y (from search results) |
| 2 | **Average market price of dwellings, per m², by district centre** | NSI: `https://www.nsi.bg/en/content/3149/market-prices-dwellings` and the Housing Fund section of `https://www.nsi.bg/en/statistical-data/90/304`; INFOSTAT `https://infostat.nsi.bg` (xlsx/csv export) | XLS/CSV, quarterly + annual, 28 district centres + national, existing dwellings only | 1993 (metadata says the survey ran 1993–2014; continuity needs checking) | unknown (one third party cites Q2 2026 ≈ €2,538/m²) | **UNVERIFIED** | — |
| 3a | **Building permits / construction started (absolute counts)** | NSI quarterly release "Building permits issued and construction started", e.g. `https://www.nsi.bg/en/file/37070/building_permits_issued_and_construction_started_2q2026.pdf` | PDF + XLS tables, quarterly, by district | ~2000s | Q3 2026 | UNVERIFIED | Q1 2026: 13,567 dwellings; Q2: 11,499; Q3: 8,624 (from search results) |
| 3b | Building permits **index** (Eurostat) | `sts_cobp_q?geo=BG&s_adj=NSA&unit=I21&indic_bt=BPRM_DW` (also `BPRM_SQM`, by `cpa2_1`, e.g. `CPA_F41001` residential) | JSON-stat, quarterly; **index only, no absolute `NR` values for BG** (the `unit=NR` query returned empty) | 1992-Q1 | 2026-Q3 (updated 2026-12-18) | **VERIFIED** | index values present for 2026-Q1..Q3 (e.g. 135.7 / 115.0 / 86.2 for one CPA cut) |
| 4 | **Dwellings completed** (newly built) | NSI "Short-term statistics of residential buildings", e.g. `https://www.nsi.bg/en/file/37286/short_term_statistics_of_residential_buildings.pdf`; annual detail in Housing Fund | PDF/XLS, quarterly + annual | — | Q3 2026 likely | **UNVERIFIED** | — |
| 5 | **Housing stock** (dwellings, buildings) | NSI Housing Fund, annual as of 31 Dec (Housing Fund section, INFOSTAT) | XLS/CSV, annual, by district/municipality | — | 2025 likely | **UNVERIFIED** | — |
| 6 | **Construction cost index, new residential buildings** | Eurostat `sts_copi_q?geo=BG&indic_bt=COST&unit=I21&s_adj=NSA` (also `I15`, `PCH_PRE`, `PCH_SM`) | JSON-stat, quarterly | 1953-Q4 (dataset; BG start probably later) | 2026-Q3 (updated 2026-12-18) | **VERIFIED** | I21: 223.3 / 230.8 / 231.1 (2026Q1–Q3); y/y % 13.9 / 9.6 / 10.2 |
| 7 | **Rent component of HICP** (actual rentals, CP041) | Eurostat `prc_hicp_minr?geo=BG&coicop18=CP041&unit=I25` (also `I15`, `RCH_A`, `RCH_M`). **Note:** the old `prc_hicp_midx` stops at 2025-12 because Eurostat switched to ECOICOP v2 (`coicop18`) | JSON-stat, monthly | 1996-01 | 2026-11 (updated 2026-12-17) | **VERIFIED** | I25: 110.33 ×3 (Sep–Nov 2026); I15 163.89; y/y 7.6 / 6.7 / 6.6 % |
| 8a | **Average wage, annual** (Eurostat) | `nama_10_fte?geo=BG&unit=EUR` (average full-time adjusted salary per employee) | JSON-stat, annual | 1995 | 2025 (updated 2026-11-06) | **VERIFIED** | 2023 €13,503; 2024 €15,387; 2025 €16,201 (NAC = EUR now, history converted) |
| 8b | Net earnings (tax-wedge model) | `earn_nt_net?geo=BG` | annual | — | 2025 | VERIFIED (not ideal) | — |
| 8c | **Average monthly/quarterly wage** (NSI) | NSI "Employees and average wages" quarterly release + INFOSTAT; by district | quarterly | 2000s | Q3 2026 likely | **UNVERIFIED** | — |
| 9 | **New housing loans volume** (BNB via ECB MIR) | `MIR/M.BG.B.A2C.A.B.A.2250.EUR.N` | CSV/JSON, monthly, EUR mn new business | 2007-01 | 2026-10 (Last-Modified 2026-12-02) | **VERIFIED** | Aug 622.71, Sep 644.00, Oct 675.32 |
| 10 | **Outstanding housing loans** (BNB via ECB BSI) | `BSI/M.BG.N.A.A22.A.1.U2.2250.Z01.E` (`.4.` = annual growth rate) | CSV/JSON, monthly, EUR mn stocks | 2014-01 in this series | 2026-10 (Last-Modified 2026-11-26) | **VERIFIED** | Aug 19,361.1; Sep 19,678.8; Oct 20,034.4 |
| 11 | **Avg interest rate on new housing loans** (ECB MIR) | `MIR/M.BG.B.A2C.A.R.A.2250.EUR.N` (an `AM` variant starts only in 2026-01) | CSV/JSON, monthly, % p.a. | 2007-01 | 2026-10 | **VERIFIED** | 2.42 / 2.41 / 2.43 % |
| 11b | Same data, BNB native | `https://www.bnb.bg/bnbweb/groups/public/documents/bnb_download/s_ir_all_tables_bg.xlsx` (sheets LOAN_NBF_HH, LOAN_NBO_HH, APRC, LOAN_OA_HH…; rows labelled "Жилищни кредити") | XLSX, monthly | 2000s | Last-Modified 2026-11-26 | **VERIFIED** (downloaded, 1.5 MB; has ETag + Last-Modified) | Values not parsed (no openpyxl); prefer ECB |
| 12 | Housing cost overburden (bonus) | Eurostat `ilc_lvho07a?geo=BG` | annual | 2003 | 2025 | VERIFIED | — |

Example full call:
```
curl "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hpi_q?geo=BG&unit=I15_Q&purchase=TOTAL&lastTimePeriod=3&format=JSON&lang=EN"
curl "https://data-api.ecb.europa.eu/service/data/MIR/M.BG.B.A2C.A.R.A.2250.EUR.N?format=csvdata&lastNObservations=3"
```

## 2. Does NSI have an open data API?
- **No public REST API was found.** The sources below come from search results; none could be tested.
  - **INFOSTAT** (`https://infostat.nsi.bg`) has free standard tables with manual xlsx/csv/pdf export. It is a JSF web app, so it is not script-friendly.
  - NSI has a page titled "Dissemination DataBase – SDMX 2.1 Referent Infrastructure". I could not confirm its endpoints.
  - NSI datasets are also mirrored on `data.egov.bg`, which has a JSON API (`POST /api/searchDataset`, `/api/getResourceData`). It returned 403 here.
- **Tested example call:** not possible, since every NSI host returned 429 and data.egov.bg returned 403.
- **Practical substitute:** most of the NSI series Bulgaria reports to Eurostat are in Eurostat's API (items 1, 3b, 6, 7, 8a), usually 0–10 days after the NSI release.
- **NSI-only series** are average €/m² by city, absolute permits/completions, housing stock and quarterly wages. For these, either scrape the NSI release XLS manually and commit it to the repo as a CSV, or retry from a non-blocked IP.

## 3. Release calendars
- **NSI:** monthly calendar pages, e.g. `https://nsi.bg/en/node/22302` (May 2026) and `https://nsi.bg/en/announcements`.
  - Housing price statistics (HPI + average prices): about 80–85 days after quarter end, e.g. Q3 2026 reportedly 2026-12-23.
  - Building permits / construction started: about 35 days after quarter end (Q1 2026 on 4 May; Q4 2025 on 3 Feb).
  - Residential buildings completed: about 45 days after quarter end.
  - Wages: about 45 days after quarter end.
  - CPI/HICP: mid-month.
- **Eurostat:**
  - Release calendar: `https://ec.europa.eu/eurostat/news/release-calendar`.
  - The machine-readable "last update" per dataset is in the TOC: `https://ec.europa.eu/eurostat/api/dissemination/catalogue/toc/txt?lang=en` (verified, tab-separated: last data update, data start, data end).
  - Typical timing: HPI about 92 days after the quarter (Q2 came on 2026-10-01; releases fall in early Jan/Apr/Jul/Oct); HICP about the 17th of each month; sts_cobp/copi updated continuously (2026-12-18).
- **BNB:**
  - Calendar: `https://www.bnb.bg/AboutUs/PressOffice/POCalendar/index.htm?searchBy=1&r=Statistics`, which lists e.g. "Лихвена статистика – Ноември 2026" on 30.12.2026 14:00.
  - Interest-rate statistics and deposits/loans come out around the last working day of the following month. ECB's copy updates within about 1–3 days (MIR Oct data on 2026-12-02; BSI on 2026-11-26).
  - ECB calendar: `https://www.ecb.europa.eu/press/calendars/statscal/html/index.en.html`.

## 4. Licensing / reuse
- **Eurostat:** free reuse with attribution under the Commission reuse policy (Decision 2011/833/EU, equivalent to CC BY 4.0). Cite "Source: Eurostat (dataset code)".
- **ECB / BNB:** ECB statistics may be reused free of charge with the source cited ("Source: ECB/BNB"). BNB terms are at `https://www.bnb.bg/AboutUs/PressOffice/PORightsUsing/index.htm`; the page loaded but I did not extract the text, and BNB requires citing the source.
- **NSI:** "License to use statistical information produced and disseminated by NSI" v2.0:
  - `https://www.nsi.bg/en/pages/license-to-use-statistical-information-produced-and-disseminated-by-the-national-statistical-institute-485`
  - PDF: `https://www.nsi.bg/sites/default/files/files/pages/LicenceNSI_2.0_en.pdf`
  - It gives free reuse under Bulgaria's public-sector-information reuse regulation, with the source cited. I could not open it to confirm (429).

## 5. Recommended ingestion approach (static site + scheduled GitHub Actions)
1. **Primary sources (keyless, stable, verified):**
   - Eurostat JSON-stat: `prc_hpi_q`, `prc_hpi_a`, `sts_cobp_q`, `sts_copi_q`, `prc_hicp_minr`, `nama_10_fte`.
   - ECB Data API: MIR rate + volume, BSI outstanding.
   - Together these cover HPI (new/existing), permits index, construction cost, rent inflation, wages (annual) and all three mortgage series.
2. **Detect new data cheaply:**
   - **Eurostat:** fetch the TOC txt once per run (~a few MB, one request) and compare the "last update of data" column for your dataset codes against a committed `state.json`. Re-download only the datasets that changed. The `updated` field in each JSON-stat response and the SDMX dataflow annotation `UPDATE_DATA` (`/sdmx/2.1/dataflow/ESTAT/prc_hpi_q`) give the same information. The Eurostat data endpoint did **not** return ETag/Last-Modified headers.
   - **ECB:** responses carry `Last-Modified` and `ETag`. A conditional `If-None-Match` still returned 200 in testing, so don't rely on 304. Compare the stored `Last-Modified` value, or use `lastNObservations=1` as a cheap probe. `updatedAfter=` worked but returned a 404 with "no results" when nothing had changed, which makes a cheap check.
   - **BNB XLSX:** has an Apache `ETag` and `Last-Modified`, so a HEAD request is enough.
3. **Schedule:** daily cron, e.g. `0 9 * * *` UTC (cheap because it is change-gated). Or target the release days: 1st–3rd of Jan/Apr/Jul/Oct for the Eurostat HPI, about the 18th monthly for HICP, and the 1st–3rd and last working day monthly for BNB/ECB. Commit normalized JSON/CSV to the repo, then rebuild and deploy only if `git diff` is non-empty.
4. **NSI-only series** (average €/m² by city, absolute permits/completions, housing stock, quarterly wages):
   - Treat as phase 2. Cloudflare rate-limits automated clients (429/1027), and GitHub runners will likely be blocked too.
   - Options: a manually updated committed CSV (quarterly, about 4 times a year); retry INFOSTAT csv export or data.egov.bg from a non-blocked network; or the NSI SDMX infrastructure if it is confirmed to exist.
   - Fail soft: keep the last good data if a fetch fails.
5. **Gotchas:**
   - Bulgaria adopted the euro on 2026-01-01. Eurostat/ECB series are in EUR, with NAC = EUR and history converted. NSI pre-2026 tables are in BGN; the fixed rate is 1.95583.
   - `prc_hicp_midx` is frozen at 2025-12. Use `prc_hicp_minr` with the `coicop18` dimension.
   - Eurostat `sts_cobp_q` has no absolute counts for BG, only indices.
   - JSON-stat values are a sparse dict indexed by row-major position across `size`. Decode them with the dimension index maps, not by position.

---

## Update 2026-12-19: NSI city-level prices

- **The old "average market prices of dwellings per m²" survey was discontinued.** NSI metadata (archived page `nsi.bg/en/content/3149/market-prices-dwellings`) says it ran 1993–2014 and was replaced by the house price index. NSI's own table points readers to **"House price indices (HPI), by regions"** for current data. Older years remain in INFOSTAT.
- **The current city/regional source** is the HPI by statistical regions and for the largest cities, in INFOSTAT and the quarterly "Housing price statistics" release (`nsi.bg/en/announcement/housing-price-statistics-*`, roughly 80–85 days after quarter end).
- **Access status (19 Dec 2026, ~22:00 UTC):**
  - `www.nsi.bg` and `infostat.nsi.bg` returned Cloudflare **Error 1027**, meaning "the owner has reached their plan limits". The whole site was down for everyone, not just for us.
  - `data.egov.bg` returned 403 to both the browser and curl.
  - The new NSI site renders announcements client-side, so archived copies don't contain the tables.
- **Plan:**
  1. Retry once NSI's quota resets (likely 00:00 UTC).
  2. Locate the INFOSTAT export or the release XLS for the regional and city HPI.
  3. Add an `nsi` adapter that keeps the last good data when NSI is unreachable.
  4. Fall back to a committed CSV in `data/manual/` if automated access keeps failing.

## Update 2026-12-20: NSI access routes

- **Status at 07:00–07:10 UTC:** the Cloudflare 1027 quota error is gone. NSI now serves its own "Сайтът е временно недостъпен" page (HTTP 503, `Retry-After: 300`) on every host, including `/ddb2.1`, `statlib` and `/opendata`. It looks the same from NL and US networks, so it's down for everyone. Infostat (`infostat.nsi.bg/infostat/pages/module.jsf`) now redirects to `www.nsi.bg/pages/is-infostat-926`.
- **data.egov.bg:** Apache returns 403 on every path, including the API, from both the NL and US networks. `www.egov.bg` answers 200. It may be blocking non-Bulgarian addresses; this needs a test from a Bulgarian connection.
- **NSI open-data API** (found through data.europa.eu, which harvests data.egov.bg). It needs no key, and per dataset `id` offers:
  - `https://www.nsi.bg/opendata/getopendata.php?l=en&id=ID`: CSV with columns `RevisionColumn, <dimension codes>…, periods, ValueColumn`.
  - `.../getopendata_json.php?l=en&id=ID`: JSON-stat.
  - `.../getfields.php?l=en&id=ID`: column names.
  - `.../getcodelists.php?l=en&id=ID`: code → label (Bulgarian text in windows-1251).
  - Index of all datasets: `https://www.nsi.bg/opendata/?l=bg` (131 in the Dec 2025 archive copy).
- **What the open data covers:** no house price index. It does have municipal and district detail that Eurostat lacks:

  | id | Dataset |
  |---|---|
  | 654 | Building permits for new buildings by district: count, dwellings, m² |
  | 1169 | Population by municipality, residence, sex |
  | 1130 | Births by municipality |
  | 1139 | Deaths by municipality |
  | 1363 | Accommodation by district |
  | 612 | Average gross wage by activity |
  | 818 | Marriages by municipality |
  | 819 | Divorces by municipality |

- **City and regional house prices** are only in Infostat and the quarterly "Housing price statistics" release.

### NSI open-data connector (`scripts/ingest/adapters/nsi.ts`)

- **Datasets read:**

  | id | Content | Stored as |
  |---|---|---|
  | 654 | Dwellings in residential building permits, quarterly | `nsi-permits-dwellings`, `nsi-permits-area` (national) and `nsi-permits-district-*` (28 districts) |
  | 1169 | Population of all municipalities | One table, `data/tables/pop-municipality.json` |

- **While nsi.bg is down:** the job reports HTTP 503 and keeps the last good data.
- **Fallback:** set `NSI_OPENDATA_BASE` to another URL, or to a local folder (`file:///path`) containing `<id>-data.csv` and `<id>-codes.csv` as downloaded from NSI. Series then say in their notes that they come from a copy.
- **Current data** is live from nsi.bg since 2026-12-22: permits to Q3 2026, municipalities to 2025. It was first seeded from Internet Archive copies.
- **No forecasts** for district permits (lumpy counts), nor for any series whose latest value is too old: more than 18 months for monthly and quarterly data, 30 months for yearly data.

## Update 2026-12-22: NSI is back, and Infostat is readable

nsi.bg, its open data and a rebuilt Infostat (`https://www.nsi.bg/en/infostat`, about 1,900 datasets) are all online. data.egov.bg still returns 403.

### Infostat connector (`scripts/lib/infostat.ts`, `scripts/ingest/adapters/infostat.ts`)

- **How it works:** GET `/en/infostat/<id>` for the filter options, then POST them all back as JSON in `filters[__dataJSON]`. The answer is the whole dataset as one HTML pivot table. No login or cookie needed.
- **Datasets read:**

  | id | Content | Stored as |
  |---|---|---|
  | 1423 | House price index, six cities, total/new/existing, from 2015 | `hpi-city-<city>-<type>` |
  | 1943, 1939 | Number of home sales, % on a year earlier, six cities (from 2022) and country | `sales-city-<city>-<type>`, `sales-city-country-<type>` |
  | 1939, 1933 | Number and value of home sales, national, from 2017 | `sales-count`, `sales-value` (index we chain from quarterly changes) |

- **Safeguards:** the job fails, keeping the last good data, if a table's width does not match its header, if base years are mixed, or if the chained sales index drifts more than 1 point from the yearly change NSI publishes.
- **Withheld data:** NSI has not published new-build prices for Ruse since Q4 2022 (low reliability).
- **Next house price release:** 23 December 2026 (Q3 2026), then 26 March, 24 June and 23 September 2027.
- **Not used:** 1434/1439, average prices per square metre by district centre. NSI stopped them in 2014.
- **Worth adding later:** 549 (completed dwellings by district and rooms), 534 (housing stock by district), 2140 (income by district).

### Wages and incomes (`scripts/ingest/adapters/wages.ts`)

| id | Content | Stored as |
|---|---|---|
| 2420 | Average gross monthly wage, total/public/private, from 2000 | `wage-month`, `wage-public`, `wage-private` |
| 2418, 2422 | The same by sector (19) and district (28), from 2008 | tables `wage-sector`, `wage-district` |
| 2584 + 2861 | Annual pay of men and women, from 2000 | `wage-men`, `wage-women`, `wage-gap`, table `wage-gap-sector` |
| 2701 | Income per household member, quarterly, from 2010 | `income-quarter` |
| 2676 | Income by decile and by source, yearly | tables `income-decile`, `income-source` |
| 2140, 259, 258 | Median income by district, Gini, richest/poorest 20% | table `income-district`, `income-gini`, `income-ratio` |
| 619 | What an average income buys | table `income-buys` |

- **Source error in 2584 (and its lev twin 1650):** the 2025 rows are mislabelled. "Public sector" holds the men's average and "Private sector" the women's, which would put the pay gap at 4%. Table 2861 gives 17% and agrees with earlier years, so 2025 comes from there.
- **Safeguards:** the national average must match in 2418, 2420 and 2422 every month; a year of pay by sex is dropped if the overall average is not a plausible mix of men and women; all 28 districts, 19 sectors and 10 deciles must be present.

### Context indicators (Eurostat, `ctx-*`)

Economic sentiment (Bulgaria, EU), consumer and builders' confidence, 3-month Euribor, industrial production, retail sales, employment rate, vacancies, EU growth and EU prices. They feed the indicator model (`src/lib/indicators.ts`); several are also shown on the labour page.

## Topics and tools (Eurostat, added 2026-12-22)

- `scripts/ingest/adapters/topics.ts`: 81 series for trade, industry, farming, education, health, energy, public finances and safety (`trade-*`, `ind-*`, `agri-*`, `edu-*`, `health-*`, `energy-*`, `fin-*`, `safe-*`). None feed the indicator model. Only `trade-exports`, `trade-imports`, `ind-producer-prices`, `ind-construction` and `fin-debt` get a forecast.
- `scripts/ingest/adapters/tools.ts`: the tables behind the tools.

  | Table | Content | Note |
  |---|---|---|
  | `pay-spread` | Pay at the 10th, 50th and 90th percentile, 2018 and 2022 | 2018 covers firms with 10+ employees, 2022 all sizes; both leave out public administration. The dimension is called `quantile`, not `quant_inc` |
  | `min-wage` | Minimum wage | |
  | `income-cutoffs` | Household income cut-offs | Filter with `statinfo=TC`; the 2025 survey reflects 2024 incomes |
  | `price-groups` | Consumer prices for 22 groups that together make up the whole basket, last 61 months | NSI Infostat 2791 first, Eurostat `prc_hicp_minr` as the backup |
  | `price-weights` | Weights of the same groups, latest year | Eurostat `prc_hicp_iw`; must add up to 1,000 |
  | `pay-eu`, `pay-eu-growth`, `fx-quarter` | Full-time pay in each EU country (2022 survey), hourly wage growth and exchange rates since | Moves the survey to the latest quarter; a country that stops reporting is carried on with EU growth |
  | `pay-eu-tax`, `price-levels` | Gross and net pay at six pay levels; price levels | Take-home pay and purchasing power abroad |
  | `age-structure`, `life-table` | People by age; years of life left | |
  | `life-table-sex` | Years of life left at 60 to 80, by sex | For the retirement tool |

- **Pay percentile** (`src/lib/pay.ts`): survey points moved forward with the average wage, lowest pay held above the minimum wage. Applied from 2018 to 2022 it gives 420 / 695 / 1,735 against 372 / 684 / 1,672 measured.
- **Opening numbers of the tools:** pay is the middle worker's (`typical` in `payData`), a household's income is two of those after tax, and the old pay in the raise tool is the same worker three years earlier; these follow the data. Set by hand, review once a year: €900 a month of household spending (household budgets: €12,436 a year in 2025, 80% of it consumption), €25,000 saved for a home (gives a loan near €140,000, the 2026 average reported by loan brokers), €5,000 of savings (household deposits per person in 2021), 60% of take-home pay spent with VAT, 30 litres of fuel.
- **Update by hand:** `LIMITS` in `src/lib/loan.ts` when the central bank changes its home-loan limits (80% / 45% from February 2027 is already in), and `src/lib/retire.ts` if article 68 changes.
- **Update by hand:** `RULES` in `src/lib/pay.ts` (contributions, cap, tax): add a line with the month new rules start, and builds from that month on use it. The 2,400 € cap from January 2027 is already in. `src/lib/tax.ts` holds the VAT rate and fuel excise (363.02 € petrol, 330.29 € diesel per 1,000 l, August 2026). The next pay survey is for October 2026.

### Panel for the pooled outlooks (`scripts/ingest/adapters/panel.ts`, added 2026-12-22)

Inputs to `src/lib/panel.ts`, stored in `data/panel/` and not shown as series.

| File | Source | What |
|---|---|---|
| `housing.json` | Eurostat `prc_hpi_q`, `prc_hpi_hsnq` (`RCH_A`) | House price index and home sales (% on a year earlier) for every country that publishes both, about 20 |
| `rates.json` | ECB `MIR/M..B.A2C.A.R.A.2250.EUR.N` | Rate on new housing loans, 21 euro-area countries |
| | Eurostat `irt_st_m` | Three-month Euribor |
| | ECB `YC` `SR_3M`, `IF_1Y` | Expected change in short rates over the next year: 1-year forward minus 3-month spot, monthly averages |
| | ECB `FM/B.U2.EUR.4F.KR.DFR.LEV` | Deposit facility rate, by effective date |

Not used yet: the Registry Agency publishes the number of property sales about two months before NSI
(Q3 2026: 45,312, down 22.1% on the year, as reported by the press), but we found no keyless data feed.

### More topics (`scripts/ingest/adapters/topics-more.ts`, added 2026-12-22)

Air and nature (`env-*`), cars and travel (`trans-*`), internet and technology (`digi-*`). The header of the
file lists what was tested and left without a forecast, and why.

- **Break in `road_eqr_carmot`:** until 2012 "new" cars include used imports (196,614 in 2012, 15,114 in 2013), so `trans-new-cars` starts in 2013.
- **Break in online shopping:** the 2002–2019 and 2020+ surveys are separate datasets with a changed question; only the second is used.
- **`sdg_11_52` deaths are modelled** by the European Environment Agency, not counted.

Poverty and living conditions (`living-*`) and family (`fam-*`) are in the same file. Savings and loans (`sav-*`) come
from the BNB through the ECB, in `scripts/ingest/adapters/savings.ts`; its header explains the seams at January 2020
and at the switch to the euro, and why total deposits have no forecast for now.

Pensions (`pen-*`), science (`sci-*`) and districts and regions (`reg-*`) are also in `topics-more.ts`. Culture (`cul-*`)
comes from NSI Infostat (tables 428, 728, 768, 731, 1476, 1469), in `scripts/ingest/adapters/culture.ts`. District GDP
(`nama_10r_3gdp`) is published about a year later than the national figure.

## NSI first, Eurostat as the backup (added 2026-12-22)

Where NSI and Eurostat publish the same figure, the site shows NSI's. The list of series and tables is
`scripts/lib/nsiFirst.ts`; `scripts/ingest/adapters/nsi-first.ts` runs after the Eurostat adapters.

- **Eurostat's copy** of these series goes to `data/eurostat/`, not to `data/series/`. It is the check and the backup.
- **NSI is used when** it answers, has a value for every period Eurostat has since NSI's start, reaches at least as far, and agrees with
  Eurostat in 90% of shared periods (within 0.5% unless the series says otherwise).
- **If NSI cannot be read,** the last good NSI data stays until Eurostat has a newer period. If NSI answers but fails a check, Eurostat is shown.
  The run prints which series and why.
- **Earlier years:** where NSI's table starts later, Eurostat's years come first in the line and the credit says so (`earlier` in the series file).
  Causes of death are never joined, because the two count slightly differently.

| Special case | What we do |
|---|---|
| Population (1062) | NSI from 2023 only. It did not revise the years before the 2021 census, which would show a false drop of 390,000 people. 31 December counts as 1 January of the next year |
| Migration (120), hospital beds (2169), doctors (2170, 2235) | NSI from 2022, for the same reason |
| House prices (860) | NSI's base is 2025 = 100, Eurostat's 2015 = 100; shown as NSI has it |
| GDP growth (2756) | Calculated from NSI's constant-price GDP, because its own index is in whole percents |
| Government revenue, spending, balance (2761 / 2751) | Share of GDP calculated from NSI's amounts |
| Cancer deaths (1568, 1569, 1829) | NSI groups all neoplasms (C00–D48), about 0.7% more than malignant ones only |
| Births outside marriage (1026), research spending as a share of GDP (2716 / 2751) | Calculated from NSI's counts and amounts |
| People 65+ per 100 of working age (113) | NSI from 1 January 2023, for the same census reason; 31 December counts as 1 January of the next year |
| Work at 55–64 (1618) | NSI from 2021: it did not revise 2011–2020 after the census |
| Severe hardship (2263) | Taken from the table by income, because the one by age (1920) comes back empty |
| Unemployment by region (886) | NSI counts people aged 15 and over, Eurostat 15–74; within 0.3 points of each other from 2005, the first NSI year used |
| GDP per person by district (2786) | The English labels say levs, but the values are euro. Eurostat rounds to €100 |
| Online shopping (1048) | From 2020, when the question changed |
| Rail passengers (775) | The English label says "thousand tons"; the values are thousand passengers |

**Still from Eurostat, although NSI has a table on the subject:**

| Series | Why |
|---|---|
| Hotel nights and guests by month | NSI's monthly table covers every kind of lodging, ours only hotels |
| Life expectancy | NSI publishes three-year averages |
| Fertility rate, median age, share over 65 | No matching national series found in Infostat |
| Unemployment, employment rate | NSI's are quarterly or not seasonally adjusted |
| Exports and imports | On 2026-12-22 NSI's table stopped at April 2026, Eurostat's reached October |
| Electricity by source, renewables, energy dependence | NSI is a month to a year behind, and by source it only starts in 2026 |
| Spending by function | NSI's readable table ends in 2023 |
| Energy and services inflation | Eurostat's own groupings, not in NSI's table |
| Food industry output | NSI splits it into three branches with no total |
| Upper secondary pupils, nurses | Counted differently |
| Permits index, quarterly government debt | NSI has permit counts (shown separately) and yearly debt |
| Age at first marriage and at first child | NSI (1752, 1753) gives the plain average; Eurostat adjusts for how many people there are of each age. NSI is up to 1.9 years higher |
| Poverty by region | NSI (134) uses a separate poverty line for each region, Eurostat one line for the country |
| GDP per person, national | NSI's table (2786) ends in 2024, Eurostat has 2025. Against the EU: Eurostat only |
| Household waste | NSI (1276) is up to 13% lower before 2023, more than the census explains |
| Household waste recycled | NSI (1672) gives tonnes sent for recycling, a different measure |
| Dust, sulphur and nitrogen oxides | NSI (365) rounds to whole thousand tonnes |
| Airport passengers | NSI (2029) is 2–5% higher than Eurostat |
| Uses the internet | NSI (1038) counts weekly use, Eurostat anyone in the last three months |
| Looks up health information | NSI (1039) has two lines with the same name |
| Pensioners, pension spending | NSI's social protection tables (2744, 2772) have no line that matches |
| Cars, electric cars, housing and what people cannot afford, household size, leaving home, life satisfaction, working life, IT and high-tech jobs, patents, graduates per 1,000 | No matching table found in Infostat |
| Crime, road safety, livestock, harvests | Not in Infostat in a matching form, or not checked yet |

## Wealth by age and what officials declared (added 2026-12-25)

**No survey of wealth by age exists for Bulgaria.** It is in neither the ECB's Household Finance and
Consumption Survey (wave 2023) nor its Distributional Wealth Accounts. `data/wealth.json` holds the inputs of
an estimate (`src/lib/wealth.ts`), typed in by hand:

- Average per adult: World Inequality Database, €46,628 for 2025 (`ahweal992j`, BGN / 1.95583). UBS gives €47,798 for 2024.
- Spread and age pattern: HFCS 2023 tables A3 and J3 for Croatia, Lithuania, Hungary and Slovakia, the
  surveyed countries where at least 85% of households own their home. WID's own spread for Bulgaria is
  not used: it is mostly imputed and its median (about €15,800) does not fit a country of home owners.
- "Индекс Богатство на българите" 2026 puts total wealth about twice as high (€555 bn before debts). The page shows the reader's place on that figure too.

When Bulgaria appears in the HFCS, replace the estimate with its own tables A3 and J3.

**Officials**: `npm run declarations -- YEAR` reads the public register (register.accbg.bg, XML, published
each August) into `data/declarations.json`. It downloads several thousand small files, six people at a time, and keeps
them in a temporary folder (`DECLARATIONS_CACHE` to choose one); the first run takes several minutes.

- **Yearly filings list only changes** in property, vehicles and companies (about a quarter of mayors file any
  property in a given year, against nine in ten on taking office). `combine` in `parse.ts` starts from the last full filing
  (on taking or leaving office), adds later purchases and takes out tables 2, 3.5 and 11 (sales). Money, loans
  given and debts (tables 4–8) are filed in full each year.
- Until 2017 every filing listed everything, so those registers serve as the starting point for long-serving mayors.
- Filings on taking and leaving office are in the registers ending in `y`, and in `2023y2` and `2019e` after local
  elections. Add the new year's folder to `EARLIER` in `build.ts`. People with no full filing get `since: null` and a note on the page.
- **Property** (`value.ts`): area × share × price per m² in the town, from `data/home-prices.json`, typed in by hand from
  ImotiTrend, a market guide. NSI stopped publishing averages after 2014; those moved on with its price index give
  Sofia €2,489 (guide 2,450), Varna 2,087 (1,750), Burgas 1,475 (1,520). Our own assumptions: other municipalities
  half the district's price (resorts the full price), villages half again, houses 70%, garages and rights to build 40%, cellars and
  sheds 30%, plots 5% per m². Fields are at NSI's national land price. Never below the price paid, unless
  that is over ten times the estimate, which is a typing slip. Property abroad is at the price paid.
- Vehicles lose 15% a year. Securities and companies are as filed, companies at registered capital. Credit cards and
  overdrafts are left out of debts: the limit is filed, not the balance.

Update `data/home-prices.json` with each new year. Before committing a new year:

- update `OFFICES` in `scripts/declarations/build.ts` (who holds which office is not in the register);
- run with `LINES=1` and read what each named person's figures are made of, against the declarations: names and amounts are typed by hand and contain slips;
- a mayor with nothing of their own but a sum for the family is usually a misspelt name.
