# weather-data worker

A standalone Cloudflare Worker (separate from the SvelteKit site) that fetches Reading's full
daily weather history from Open-Meteo once a day and serves it as one cached JSON file, so the
rest of the site never has to hit Open-Meteo's archive API on a visitor's request.

See `ROADMAP.md` ("P1 — Daily weather data snapshot") for why this exists.

## What it does

- **`scheduled`** (daily cron): fetches max/min temperature, rain, sunshine, daylight, wind and
  weather code for every day since 1940 in one request, and stores it in KV as
  `{ generatedAt, records }`.
- **`fetch`**: serves that stored JSON with a 24-hour `Cache-Control` header. Returns `503` until
  the first cron run has populated KV.

## Human setup (not done by this PR)

This worker's code is ready to deploy, but deploying it needs a few one-off, account-specific
steps that can't be done from a PR:

1. `cd workers/weather-data && yarn install`
2. Create the KV namespace: `yarn wrangler kv namespace create WEATHER_DATA`, then paste the id
   it prints into `wrangler.toml` in place of the `TODO-...` placeholder.
3. `yarn wrangler login` (or set up CI credentials for this project).
4. `yarn deploy` to publish the Worker and register its cron trigger.
5. Optionally, trigger the cron once by hand (`wrangler dev --test-scheduled` locally, or the
   "Trigger Cron" button on the Worker's dashboard page) so the snapshot exists immediately
   instead of waiting for the first scheduled run.

Once deployed, the Worker's URL (shown after `yarn deploy`) is the JSON endpoint later roadmap
steps will point the main site at.

## Commands

- `yarn test` — unit tests for the archive-fetching/parsing logic (`vitest`).
- `yarn check` — type-check.
- `yarn dev` — run the Worker locally with `wrangler dev`.
- `yarn deploy` — publish to Cloudflare.
