import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { ForecastVerdict as ForecastVerdictType } from '$lib/data/forecast-verdicts/types';
import ForecastVerdict from './ForecastVerdict.svelte';

function makeVerdict(overrides: Partial<ForecastVerdictType> = {}): ForecastVerdictType {
	return {
		slug: 'example-forecast-verdict',
		season: 'summer',
		year: 2025,
		score: 7,
		headline: 'Warmer and drier than predicted, but the heatwave call landed',
		verdict: 'The forecast called for a warm, dry summer, and that is roughly what happened.',
		stats: {
			actual: {
				meanTempMax: 23.4,
				meanTempMin: 13.1,
				totalRainfall: 142.6,
				hottestDay: 33.2,
				hottestDate: '2025-07-19',
				coldestDay: 7.8,
				coldestDate: '2025-06-02',
				wettestDay: 28.4,
				wettestDate: '2025-08-09'
			},
			normal: {
				meanTempMax: 21.9,
				meanTempMin: 12.3,
				totalRainfall: 118.2,
				hottestDay: 29.6,
				coldestDay: 8.9,
				wettestDay: 16.7
			}
		},
		generatedAt: '2025-09-04T09:00:00.000Z',
		...overrides
	};
}

describe('ForecastVerdict', () => {
	afterEach(() => {
		cleanup();
	});

	it('renders nothing when there is no verdict', () => {
		render(ForecastVerdict, { props: { verdict: null } });

		expect(screen.queryByText('How did it go?')).toBeNull();
	});

	it('shows the score, headline and verdict text', () => {
		const verdict = makeVerdict();

		render(ForecastVerdict, { props: { verdict } });

		expect(screen.getByText('How did it go?')).toBeTruthy();
		expect(screen.getByText('7/10')).toBeTruthy();
		expect(screen.getByText(verdict.headline)).toBeTruthy();
		expect(screen.getByText(verdict.verdict)).toBeTruthy();
	});

	it('shows the actual-vs-average table', () => {
		const verdict = makeVerdict();

		render(ForecastVerdict, { props: { verdict } });

		expect(screen.getByText('Mean high')).toBeTruthy();
		expect(screen.getByText('23.4°C')).toBeTruthy();
		expect(screen.getByText('21.9°C')).toBeTruthy();
		expect(screen.getByText('142.6mm')).toBeTruthy();
	});

	it('labels the verdict as analysis by Claude', () => {
		const verdict = makeVerdict();

		render(ForecastVerdict, { props: { verdict } });

		expect(screen.getByText(/Analysis by Claude, an AI model/)).toBeTruthy();
	});
});
