import { describe, expect, it } from 'vitest';
import { seasonDateRange, seasonForDate } from './forecastVerdictSeason';

describe('seasonForDate', () => {
	it('maps June to summer of the same year', () => {
		expect(seasonForDate(new Date(Date.UTC(2025, 5, 1)))).toEqual({ season: 'summer', year: 2025 });
	});

	it('maps September to autumn of the same year', () => {
		expect(seasonForDate(new Date(Date.UTC(2025, 8, 15)))).toEqual({ season: 'autumn', year: 2025 });
	});

	it('maps March to spring of the same year', () => {
		expect(seasonForDate(new Date(Date.UTC(2025, 2, 1)))).toEqual({ season: 'spring', year: 2025 });
	});

	it('maps December to winter of that same year', () => {
		expect(seasonForDate(new Date(Date.UTC(2025, 11, 1)))).toEqual({ season: 'winter', year: 2025 });
	});

	it('maps January and February to the previous year’s winter', () => {
		expect(seasonForDate(new Date(Date.UTC(2026, 0, 15)))).toEqual({ season: 'winter', year: 2025 });
		expect(seasonForDate(new Date(Date.UTC(2026, 1, 28)))).toEqual({ season: 'winter', year: 2025 });
	});
});

describe('seasonDateRange', () => {
	it('covers March to May for spring', () => {
		const { start, end } = seasonDateRange('spring', 2025);
		expect(start.toISOString().slice(0, 10)).toBe('2025-03-01');
		expect(end.toISOString().slice(0, 10)).toBe('2025-05-31');
	});

	it('covers June to August for summer', () => {
		const { start, end } = seasonDateRange('summer', 2025);
		expect(start.toISOString().slice(0, 10)).toBe('2025-06-01');
		expect(end.toISOString().slice(0, 10)).toBe('2025-08-31');
	});

	it('covers September to November for autumn', () => {
		const { start, end } = seasonDateRange('autumn', 2025);
		expect(start.toISOString().slice(0, 10)).toBe('2025-09-01');
		expect(end.toISOString().slice(0, 10)).toBe('2025-11-30');
	});

	it('covers December through the following February for winter, crossing the year boundary', () => {
		const { start, end } = seasonDateRange('winter', 2025);
		expect(start.toISOString().slice(0, 10)).toBe('2025-12-01');
		expect(end.toISOString().slice(0, 10)).toBe('2026-02-28');
	});

	it('includes 29 February for a winter running into a leap year', () => {
		const { end } = seasonDateRange('winter', 2023);
		expect(end.toISOString().slice(0, 10)).toBe('2024-02-29');
	});
});
