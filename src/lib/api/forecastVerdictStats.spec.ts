import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchSeasonVerdictStats } from './forecastVerdictStats';

// Flat weather for every day in the requested range, except a single hotter,
// colder, wetter standout day inside summer 2025 only — comfortably outside
// the 1991-2020 climate normal years — so the "actual" and "normal" branches
// of the code can be asserted against exact, known numbers.
const STANDOUT_DATE = '2025-07-15';

function makeArchiveResponse(startDate: string, endDate: string) {
	const time: string[] = [];
	for (const d = new Date(`${startDate}T00:00:00Z`); d <= new Date(`${endDate}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
		time.push(d.toISOString().slice(0, 10));
	}

	const temperature_2m_max = time.map(() => 10);
	const temperature_2m_min = time.map(() => 2);
	const precipitation_sum = time.map(() => 1);

	const standoutIndex = time.indexOf(STANDOUT_DATE);
	if (standoutIndex !== -1) {
		temperature_2m_max[standoutIndex] = 20;
		temperature_2m_min[standoutIndex] = -5;
		precipitation_sum[standoutIndex] = 15;
	}

	return {
		ok: true,
		json: async () => ({
			daily: { time, temperature_2m_max, temperature_2m_min, precipitation_sum }
		})
	};
}

describe('fetchSeasonVerdictStats', () => {
	beforeEach(() => {
		vi.stubGlobal(
			'fetch',
			vi.fn().mockImplementation(async (url: string) => {
				const params = new URL(url).searchParams;
				return makeArchiveResponse(params.get('start_date') as string, params.get('end_date') as string);
			})
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('reports the season and year requested', async () => {
		const result = await fetchSeasonVerdictStats('summer', 2025);
		expect(result.season).toBe('summer');
		expect(result.year).toBe(2025);
	});

	it('computes actual mean temperatures and total rainfall, skewed by the standout day', async () => {
		const result = await fetchSeasonVerdictStats('summer', 2025);
		// Summer is 92 days (Jun 30 + Jul 31 + Aug 31): 91 flat days at 10/2/1 plus one standout.
		expect(result.actual.meanTempMax).toBe(10.1);
		expect(result.actual.meanTempMin).toBe(1.9);
		expect(result.actual.totalRainfall).toBe(106);
	});

	it('identifies the hottest, coldest and wettest day, all on the standout date', async () => {
		const result = await fetchSeasonVerdictStats('summer', 2025);
		expect(result.actual.hottestDay).toBe(20);
		expect(result.actual.hottestDate).toBe(STANDOUT_DATE);
		expect(result.actual.coldestDay).toBe(-5);
		expect(result.actual.coldestDate).toBe(STANDOUT_DATE);
		expect(result.actual.wettestDay).toBe(15);
		expect(result.actual.wettestDate).toBe(STANDOUT_DATE);
	});

	it('averages the unaffected 1991-2020 climate normal back to the flat baseline', async () => {
		const result = await fetchSeasonVerdictStats('summer', 2025);
		expect(result.normal.meanTempMax).toBe(10);
		expect(result.normal.meanTempMin).toBe(2);
		expect(result.normal.totalRainfall).toBe(92);
		expect(result.normal.hottestDay).toBe(10);
		expect(result.normal.coldestDay).toBe(2);
		expect(result.normal.wettestDay).toBe(1);
	});

	it('throws when the upstream request fails', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
		await expect(fetchSeasonVerdictStats('summer', 2025)).rejects.toThrow('Open-Meteo error');
	});
});
