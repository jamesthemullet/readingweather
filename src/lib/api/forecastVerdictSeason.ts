export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

// Meteorological seasons: Dec-Feb winter, Mar-May spring, Jun-Aug summer,
// Sep-Nov autumn. A season is named after the calendar year its first month
// falls in, so December belongs to the same "year" as the following
// January/February (e.g. 1 Dec 2025 is winter 2025, which runs into Feb 2026).
const SEASON_MONTHS: Record<Season, [number, number, number]> = {
	winter: [12, 1, 2],
	spring: [3, 4, 5],
	summer: [6, 7, 8],
	autumn: [9, 10, 11]
};

export function seasonForDate(date: Date): { season: Season; year: number } {
	const month = date.getUTCMonth() + 1;
	const year = date.getUTCFullYear();

	if (month === 12) return { season: 'winter', year };
	if (month === 1 || month === 2) return { season: 'winter', year: year - 1 };
	if (month >= 3 && month <= 5) return { season: 'spring', year };
	if (month >= 6 && month <= 8) return { season: 'summer', year };
	return { season: 'autumn', year };
}

// The calendar range a season/year pair covers. Passing day 0 of the month
// after the season's last month gives that month's last day, leap years
// included, without any manual length-of-month lookup.
export function seasonDateRange(season: Season, year: number): { start: Date; end: Date } {
	const [startMonth, , endMonth] = SEASON_MONTHS[season];
	const endYear = season === 'winter' ? year + 1 : year;

	return {
		start: new Date(Date.UTC(year, startMonth - 1, 1)),
		end: new Date(Date.UTC(endYear, endMonth, 0))
	};
}
