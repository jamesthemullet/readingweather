// `yarn verdict:stats <post-slug>` — prints the actual weather for the
// season a given seasonal-forecast post is for, plus the 1991-2020 climate
// normal average, as JSON. Used by the forecast-verdict routine to judge how
// a forecast went; see ROADMAP.md, "How did it go?" forecast verdicts.

import { seasonForDate } from '../src/lib/api/forecastVerdictSeason';
import { fetchSeasonVerdictStats } from '../src/lib/api/forecastVerdictStats';

const GRAPHQL_ENDPOINT = 'https://blog.readingweather.co.uk/graphql';

async function fetchPostDate(slug: string): Promise<string> {
	const response = await fetch(GRAPHQL_ENDPOINT, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			query: 'query GetPostDate($slug: String!) { postBy(slug: $slug) { date } }',
			variables: { slug }
		})
	});

	const json = (await response.json()) as { data?: { postBy: { date: string } | null }; errors?: unknown };
	if (!response.ok || json.errors || !json.data?.postBy) {
		throw new Error(`Could not find a post with slug "${slug}"`);
	}

	return json.data.postBy.date;
}

async function main() {
	const slug = process.argv[2];
	if (!slug) {
		console.error('Usage: yarn verdict:stats <post-slug>');
		process.exit(1);
	}

	const postDate = await fetchPostDate(slug);
	const { season, year } = seasonForDate(new Date(postDate));
	const stats = await fetchSeasonVerdictStats(season, year);

	console.log(JSON.stringify({ slug, ...stats }, null, 2));
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exit(1);
});
