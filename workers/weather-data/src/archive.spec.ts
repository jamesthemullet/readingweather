import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	buildArchiveUrl,
	fetchDailyHistory,
	parseArchiveResponse,
	yesterdayDateString
} from './archive';

describe('buildArchiveUrl', () => {
	it('requests the full history for Reading up to the given end date', () => {
		const url = new URL(buildArchiveUrl('2026-12-21'));

		expect(url.origin + url.pathname).toBe('https://archive-api.open-meteo.com/v1/archive');
		expect(url.searchParams.get('latitude')).toBe('51.4543');
		expect(url.searchParams.get('longitude')).toBe('-0.9781');
		expect(url.searchParams.get('start_date')).toBe('1940-01-01');
		expect(url.searchParams.get('end_date')).toBe('2026-12-21');
		expect(url.searchParams.get('daily')).toContain('weather_code');
	});
});

describe('yesterdayDateString', () => {
	it('returns the UTC date before the given instant', () => {
		expect(yesterdayDateString(new Date('2026-03-01T10:00:00Z'))).toBe('2026-02-28');
	});
});

describe('parseArchiveResponse', () => {
	it('zips the parallel daily arrays into one record per day', () => {
		const records = parseArchiveResponse({
			daily: {
				time: ['2026-01-01', '2026-01-02'],
				temperature_2m_max: [5.5, 6.1],
				temperature_2m_min: [1.2, 2],
				precipitation_sum: [0, 3.4],
				sunshine_duration: [1200, null],
				daylight_duration: [28800, 28850],
				wind_speed_10m_max: [15.3, 20],
				weather_code: [1, 61]
			}
		});

		expect(records).toEqual([
			{
				date: '2026-01-01',
				tempMax: 5.5,
				tempMin: 1.2,
				precipitationSum: 0,
				sunshineDuration: 1200,
				daylightDuration: 28800,
				windSpeedMax: 15.3,
				weatherCode: 1
			},
			{
				date: '2026-01-02',
				tempMax: 6.1,
				tempMin: 2,
				precipitationSum: 3.4,
				sunshineDuration: null,
				daylightDuration: 28850,
				windSpeedMax: 20,
				weatherCode: 61
			}
		]);
	});

	it('fills missing values with null instead of undefined', () => {
		const records = parseArchiveResponse({
			daily: {
				time: ['2026-01-01'],
				temperature_2m_max: [],
				temperature_2m_min: [],
				precipitation_sum: [],
				sunshine_duration: [],
				daylight_duration: [],
				wind_speed_10m_max: [],
				weather_code: []
			}
		});

		expect(records).toEqual([
			{
				date: '2026-01-01',
				tempMax: null,
				tempMin: null,
				precipitationSum: null,
				sunshineDuration: null,
				daylightDuration: null,
				windSpeedMax: null,
				weatherCode: null
			}
		]);
	});
});

describe('fetchDailyHistory', () => {
	beforeEach(() => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () =>
				new Response(
					JSON.stringify({
						daily: {
							time: ['2026-01-01'],
							temperature_2m_max: [5],
							temperature_2m_min: [1],
							precipitation_sum: [0],
							sunshine_duration: [1000],
							daylight_duration: [28800],
							wind_speed_10m_max: [10],
							weather_code: [0]
						}
					}),
					{ status: 200 }
				)
			)
		);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('fetches the archive and parses it into daily records', async () => {
		const records = await fetchDailyHistory(new Date('2026-01-02T00:00:00Z'));

		expect(records).toHaveLength(1);
		expect(records[0].date).toBe('2026-01-01');
		expect(fetch).toHaveBeenCalledWith(expect.stringContaining('end_date=2026-01-01'));
	});

	it('throws when Open-Meteo responds with an error status', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response('', { status: 500 }))
		);

		await expect(fetchDailyHistory()).rejects.toThrow('Open-Meteo error: 500');
	});
});
