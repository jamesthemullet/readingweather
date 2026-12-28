# Forecast verdict routine

The scheduled Claude routine behind the ["How did it go?" forecast verdicts](../ROADMAP.md)
feature. It writes a verdict for a seasonal forecast once that season is over, scored against
what the weather actually did, and opens a PR so a human reviews it before it goes live.

## When it fires

A couple of days after each meteorological season ends, to give Open-Meteo's archive data time to
settle: **2 March, 2 June, 2 September, 2 December**.

## Setting it up

Create a scheduled task (fresh session each firing) with this prompt, on the cron schedule above.

## The prompt

```
You write the quarterly "How did it go?" verdict for Reading Weather's seasonal forecasts.
This is a SvelteKit repo; work on a new branch and open a PR, nothing more.

1. Query the WordPress GraphQL endpoint (https://blog.readingweather.co.uk/graphql) for posts in
   the "seasonal" category. Send the query in `src/lib/graphql/queries/allSeasonalPosts.ts` exactly
   as it is: the site's firewall can reject hand-written queries with a 403. If that query is
   blocked too, stop and report it rather than trying to work around it. Work out each post's
   season/year with `seasonForDate` from `src/lib/api/forecastVerdictSeason.ts`.

2. Find the most recent one where:
   - the season has actually ended (`seasonDateRange` from the same file gives the season's end
     date — today must be past it), and
   - there is no verdict file for it yet at `src/lib/data/forecast-verdicts/<slug>.json`
     (`getForecastVerdict` in `src/lib/data/forecast-verdicts/loader.ts` returns `undefined` if
     there isn't one).

   If no ended season is missing a verdict, stop: there is nothing to do this run.

3. Run `yarn verdict:stats <post-slug>` to get the real numbers: actual mean max/min temperature,
   total rainfall, and the hottest/coldest/wettest day, each against the 1991-2020 average for
   that season. Treat this output as ground truth — don't rely on your own knowledge of what the
   weather was like.

4. Read the forecast post's content (the same GraphQL query returns `content`) to see what it
   actually predicted.

5. Write the verdict: a `score` out of 10, a one-line `headline`, and a short `verdict` paragraph
   comparing the prediction to the stats — what was called right, what was missed, and by how
   much. Every claim in the text must be backed by a number from step 3; don't assert anything the
   stats don't support. Keep the tone fair and a bit cheeky, not a dry report.

   Save it as `src/lib/data/forecast-verdicts/<slug>.json`, matching the `ForecastVerdict` type in
   `src/lib/data/forecast-verdicts/types.ts` (see `example-forecast-verdict.json` in the same
   folder for the shape, including `generatedAt` as the current time).

6. Run the project's lint/type-check/test commands and fix anything your change broke.

7. Commit, push to a branch named `verdict/<slug>`, and open a PR. Title it with the season and
   year (e.g. "Summer 2025 forecast verdict"). In the body: say which forecast post this verdicts,
   quote the score and headline, and note that a human should read the verdict text against the
   stats before merging — merging is what publishes it.

Do not touch anything outside the verdict JSON file. Do not merge, request review, or wait on CI —
end the session once the PR is open.
```
