import { describe, expect, it } from 'vitest';
import { getForecastVerdict } from './loader';

describe('getForecastVerdict', () => {
	it('returns the verdict for a slug that has one', () => {
		const verdict = getForecastVerdict('example-forecast-verdict');

		expect(verdict).toMatchObject({
			slug: 'example-forecast-verdict',
			season: 'summer',
			year: 2025,
			score: 7
		});
		expect(verdict?.stats.actual.hottestDay).toBe(33.2);
		expect(verdict?.stats.normal.hottestDay).toBe(29.6);
	});

	it('returns undefined for a slug with no verdict', () => {
		expect(getForecastVerdict('no-such-forecast')).toBeUndefined();
	});
});
