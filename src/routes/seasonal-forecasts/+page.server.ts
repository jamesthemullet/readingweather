import { getForecastVerdict } from '$lib/data/forecast-verdicts/loader';
import type { ForecastVerdict } from '$lib/data/forecast-verdicts/types';
import { fetchGraphQL } from '$lib/graphql/api';
import ALL_SEASONAL_POSTS_QUERY from '$lib/graphql/queries/allSeasonalPosts';
import type { SeasonalPostsResponse } from '$lib/types';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch }) => {
	const posts = await fetchGraphQL<SeasonalPostsResponse>(ALL_SEASONAL_POSTS_QUERY, {}, fetch);

	const verdicts: Record<string, ForecastVerdict> = {};
	for (const post of posts.posts.nodes) {
		const verdict = getForecastVerdict(post.slug);
		if (verdict) verdicts[post.slug] = verdict;
	}

	const scores = Object.values(verdicts).map((verdict) => verdict.score);
	const averageScore = scores.length
		? Math.round((scores.reduce((total, score) => total + score, 0) / scores.length) * 10) / 10
		: null;

	return { posts, verdicts, averageScore };
};
