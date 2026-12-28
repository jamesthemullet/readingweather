import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ForecastVerdict } from '$lib/data/forecast-verdicts/types';
import type { AllPostsNode } from '$lib/types';
import PostList from './PostList.svelte';

function makeVerdict(overrides: Partial<ForecastVerdict> = {}): ForecastVerdict {
	return {
		slug: 'sunday-forecast',
		season: 'summer',
		year: 2025,
		score: 7,
		headline: 'Headline',
		verdict: 'Verdict text',
		stats: {
			actual: {
				meanTempMax: 1,
				meanTempMin: 1,
				totalRainfall: 1,
				hottestDay: 1,
				hottestDate: '2025-01-01',
				coldestDay: 1,
				coldestDate: '2025-01-01',
				wettestDay: 1,
				wettestDate: '2025-01-01'
			},
			normal: { meanTempMax: 1, meanTempMin: 1, totalRainfall: 1, hottestDay: 1, coldestDay: 1, wettestDay: 1 }
		},
		generatedAt: '2025-01-01T00:00:00.000Z',
		...overrides
	};
}

function makePost(overrides: Partial<AllPostsNode> = {}): AllPostsNode {
	return {
		date: '2026-09-01T10:00:00.000Z',
		slug: 'sunday-forecast',
		title: 'Sunday Forecast',
		content: '<p>First paragraph.</p><p>Second paragraph.</p>',
		...overrides
	};
}

describe('PostList', () => {
	afterEach(() => {
		cleanup();
	});

	it('renders a list item with heading and link for each post', () => {
		const posts = [makePost({ slug: 'post-one', title: 'Post One' }), makePost({ slug: 'post-two', title: 'Post Two' })];

		render(PostList, { props: { posts } });

		const list = screen.getByRole('list');
		expect(list.querySelectorAll(':scope > li')).toHaveLength(2);
		expect(screen.getByRole('heading', { name: 'Post One' })).toBeTruthy();
		expect(screen.getByRole('heading', { name: 'Post Two' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'Post One' })).toHaveProperty('href', expect.stringContaining('/post-one'));
	});

	it('shows only the first paragraph and a "read more" link in preview mode', () => {
		const posts = [makePost()];

		render(PostList, { props: { posts, preview: true } });

		expect(screen.getByText('First paragraph.')).toBeTruthy();
		expect(screen.queryByText('Second paragraph.')).toBeNull();
		expect(screen.getByRole('link', { name: 'Read full forecast: Sunday Forecast' })).toBeTruthy();
		expect(screen.queryByRole('link', { name: /View or add a comment/ })).toBeNull();
	});

	it('shows the full content and a comment link outside of preview mode', () => {
		const posts = [makePost()];

		render(PostList, { props: { posts } });

		expect(screen.getByText('First paragraph.')).toBeTruthy();
		expect(screen.getByText('Second paragraph.')).toBeTruthy();
		expect(screen.getByRole('link', { name: 'View or add a comment on Sunday Forecast' })).toBeTruthy();
		expect(screen.queryByRole('link', { name: /Read full forecast/ })).toBeNull();
	});

	it('gives the first post an eager, high-priority image and later posts a lazy one', () => {
		const posts = [
			makePost({
				slug: 'first-post',
				title: 'First Post',
				featuredImage: { node: { sourceUrl: 'https://example.com/first.jpg', srcSet: '', altText: 'First' } }
			}),
			makePost({
				slug: 'second-post',
				title: 'Second Post',
				featuredImage: { node: { sourceUrl: 'https://example.com/second.jpg', srcSet: '', altText: 'Second' } }
			})
		];

		render(PostList, { props: { posts } });

		const firstImage = screen.getByAltText('First');
		const secondImage = screen.getByAltText('Second');

		expect(firstImage).toHaveProperty('loading', 'eager');
		expect(firstImage.getAttribute('fetchpriority')).toBe('high');
		expect(secondImage).toHaveProperty('loading', 'lazy');
		expect(secondImage.getAttribute('fetchpriority')).toBeNull();
	});

	it('renders no image when a post has no featured image', () => {
		const posts = [makePost()];

		render(PostList, { props: { posts } });

		expect(screen.queryByRole('img')).toBeNull();
	});

	it('strips malicious markup from post content before rendering', () => {
		const posts = [
			makePost({
				content: '<p>Hello <img src="x.jpg" onerror="alert(1)"><script>alert(1)</script></p>'
			})
		];

		render(PostList, { props: { posts } });

		expect(document.querySelector('script')).toBeNull();
		expect(document.querySelector('img')?.getAttribute('onerror')).toBeNull();
	});

	it('strips malicious markup from the preview excerpt before rendering', () => {
		const posts = [
			makePost({
				content: '<p>Hello <img src="x.jpg" onerror="alert(1)"><script>alert(1)</script></p>'
			})
		];

		render(PostList, { props: { posts, preview: true } });

		expect(document.querySelector('script')).toBeNull();
		expect(document.querySelector('img')?.getAttribute('onerror')).toBeNull();
	});

	it('shows a verdict badge for a post that has one', () => {
		const posts = [makePost({ slug: 'sunday-forecast' }), makePost({ slug: 'no-verdict-forecast' })];
		const verdicts = { 'sunday-forecast': makeVerdict({ score: 8 }) };

		render(PostList, { props: { posts, verdicts } });

		expect(screen.getByText('8/10')).toBeTruthy();
		expect(screen.getAllByText('How did it go?', { exact: false })).toHaveLength(1);
		const link = screen.getByRole('link', { name: /Read Claude's analysis/ });
		expect(link.getAttribute('href')).toBe('/sunday-forecast#forecast-verdict-heading');
	});

	it('shows no verdict badge when no verdicts are passed', () => {
		const posts = [makePost()];

		render(PostList, { props: { posts } });

		expect(screen.queryByText('How did it go?', { exact: false })).toBeNull();
	});
});
