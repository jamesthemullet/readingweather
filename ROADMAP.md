# Product Roadmap — Reading Weather

The site already covers posts, photos, seasonal forecasts, records, and a monthly summary.
Everything below is scored against four jobs:

- **Acquisition** — brings new visitors in
- **Engagement** — deepens a single visit
- **Retention** — earns a repeat visit
- **Fun** — no metric, just delight

Every feature is broken into a **PR sequence** — each step small enough for a human to review in
about 15 minutes. Genuinely atomic changes are left as one PR. Each PR
ticks off its own step in this file, so the tick lands when it merges. If part of a step is left over
(e.g. a **(human)** task), split that into its own unticked step.

## P1 — Daily weather data snapshot — *Reliability, Speed, Tech debt*

Every weather feature (records, monthly summary, streak, week in history, weekly digest, date lookup)
calls Open-Meteo's archive API while the visitor waits, several of them for every day since 1940.
Open-Meteo counts a long date range as many requests, so a few uncached page loads can use up the
free daily allowance. On Cloudflare these routes time out or return 502, and `/records` takes ~50s on
a cold render. The archive only gains new days once a day, so fetch it once a day instead.

**How it works.** A small separate Cloudflare Worker runs on a daily Cron Trigger. It fetches the full
daily history for Reading since 1940 in one request (max/min temperature, rain, sunshine, daylight,
wind, weather code), stores it, and serves it as one cached JSON file. The site fetches that file and
works everything out from it, so visitors never wait on Open-Meteo. It doesn't depend on where the
site is hosted.

- [x] **Data Worker.** New Worker in the repo (`workers/weather-data/`) with a daily cron that
  fetches the history, stores it in KV and serves it with long cache headers.
- [ ] **(human) Deploy the Data Worker.** Create its KV namespace and Cloudflare project, then deploy
  it, following `workers/weather-data/README.md`. The steps below need it live.
- [ ] **Records and monthly summary** read the snapshot instead of Open-Meteo (the two heaviest routes).
- [ ] **Streak, week in history and weekly digest** read the snapshot.
- [ ] **Date lookup** uses the snapshot's daily weather code instead of hourly codes; remove the
  now-unused Open-Meteo fetch helpers and the `archive-api.open-meteo.com` CSP entry.

## Now (ship in weeks — reuses existing infra)

### 1. Record structured data — *Acquisition, SEO*
Weather-record pages (`records`) are exactly the kind of specific, factual content search
engines like — add structured data so they can surface directly.

- [x] **One PR.** A single JSON-LD block added to the `records` template from fields that already
  exist.

### 2. "How did it go?" forecast verdicts — *Engagement, Retention, Fun*
Every seasonal forecast is a prediction nobody comes back to check. Once a season ends, Claude
writes a verdict on how the forecast went, scored against what the weather actually did, and it
shows on the forecast post. Old forecasts get a reason to be revisited and shared, and the site
gains credibility. It also adds new content four times a year without anyone having to write it.

**How it runs.** A scheduled Claude routine fires a couple of days after each season ends
(2 March, 2 June, 2 September, 2 December). It finds the seasonal forecast for the season that has
just finished. It gets the real numbers from code, not from its own knowledge. Claude does the
judgement part: what was predicted, what was called right, what was missed, and a score out of
10. It **opens a PR** adding a verdict data file, so a human reads every verdict before it goes
live and no WordPress credentials are needed. Merging the PR publishes the verdict.

- [x] **Season stats script.** `yarn verdict:stats <post-slug>` works out the season and year from
  the post. It prints JSON with the actual mean max/min temperature, total rainfall, wettest and
  hottest/coldest days, and the 1991–2020 average for each, using the Open-Meteo archive helpers
  in `src/lib/api/`. The date and season logic is a pure, tested function.
- [x] **Verdict data + loader.** A `ForecastVerdict` type (`slug`, `season`, `year`, `score`,
  `headline`, `verdict`, `stats`, `generatedAt`) stored as JSON files under
  `src/lib/data/forecast-verdicts/<slug>.json`. Add a loader that returns the verdict for a slug,
  or nothing, plus one hand-written example verdict for tests.
- [x] **"How did it go?" panel on the post page.** On `[slug]`, if a verdict exists, show the
  score, headline and verdict text, with a small actual-vs-average table under the forecast.
  Label it clearly as a Claude-written verdict.
- [x] **Verdict scores on `/seasonal-forecasts`.** Show each forecast's score as a badge in the
  list, plus a running average ("Forecasts so far: 6.8/10").
- [x] **Routine prompt.** Add `docs/forecast-verdict-routine.md`, the prompt the routine follows:
  find the latest seasonal post whose season has ended and has no verdict, run
  `yarn verdict:stats`, read the forecast, and write the verdict file. The tone is fair and a bit
  cheeky, and every claim must be backed by the stats. Then open a PR on a `verdict/<slug>`
  branch. Stop if a verdict already exists or the season hasn't ended.
- [ ] **(human) Schedule the routine.** Create the scheduled routine from that prompt.
- [x] **Backfill the last four seasons.** Verdicts for winter 2025/26, spring 2026, summer 2026 and
  autumn 2026.
- [ ] **Backfill 2025 and 2024.** `autumn-weather-forecast` (2025), `summer-weather-forecast-2025`,
  `spring-weather-forecast-2025`, `winter-weather-forecast-2024-25`,
  `autumn-2024-seasonal-weather-forecast`, `summer-weather-forecast-2024`,
  `spring-weather-forecast-2024`.
- [ ] **Backfill 2023 and 2022.** `winter-weather-forecast-2023-24`, `autumn-weather-forecast-2023`,
  `summer-weather-forecast-2023`, `spring-weather-forecast-2023`, `winter-weather-forecast-2022-23`,
  `autumn-2022-weather-forecast`, `summer-weather-forecast-2022`, `spring-2022-weather-forecast`.
- [ ] **Backfill 2021 and 2020.** `winter-forecast-2021-22`, `autumn-2021-weather-forecast`,
  `spring-weather-forecast-2021`, `winter-forecast-2020-21`, `autumn-weather-forecast-2020`,
  `seasonal-forecast-summer-2020`, `seasonal-forecast-spring-2020`.

## Yarn 4 migration — *Tech debt*

Yarn 1 is frozen (security fixes only), and Cloudflare Workers Builds defaults to Yarn 4. Until this
is done, a Cloudflare build needs `"packageManager": "yarn@1.22.22"` to stay on Yarn 1. Migrate the repo.
**Wait until the trial run in croydon-chicken-mile has landed cleanly**, then follow the same steps.

- [ ] Switch to Yarn 4 in one PR: `corepack enable` + `yarn set version stable`; add `.yarnrc.yml` with
  `nodeLinker: node-modules` (not Plug'n'Play); set `packageManager` to the exact Yarn 4 version; replace
  glob `resolutions` keys (`**/pkg` → `pkg`); regenerate `yarn.lock`; in CI run `corepack enable`
  before install and change `--frozen-lockfile` to `--immutable`. The lockfile diff is big but mechanical,
  so keep everything else out of this PR. Check that install, build, lint and tests pass locally and on the
  hosting build.
- [ ] Update docs and scripts for Yarn 4 commands (`yarn upgrade` → `yarn up`, README setup steps).

---
*Reading Weather — product roadmap, 15 December 2026*
