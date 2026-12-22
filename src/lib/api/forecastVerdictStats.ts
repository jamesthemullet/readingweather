import { type Season, seasonDateRange } from './forecastVerdictSeason';
import { assertOpenMeteoOk, fetchArchive, OPEN_METEO_ARCHIVE_URL, READING_LAT, READING_LON } from './openMeteo';

// The standard WMO 30-year climate normal period, used as "what's typical for
// this season" to score a forecast against.
const CLIMATE_NORMAL_START_YEAR = 1991;
const CLIMATE_NORMAL_END_YEAR = 2020;

type OpenMeteoArchiveResponse = {
	daily: {
		time: string[];
		temperature_2m_max: number[];
		temperature_2m_min: number[];
		precipitation_sum: number[];
	};
};

export type SeasonStatValues = {
	meanTempMax: number;
	meanTempMin: number;
	totalRainfall: number;
	hottestDay: number;
	coldestDay: number;
	wettestDay: number;
};

export type ActualSeasonStats = SeasonStatValues & {
	hottestDate: string;
	coldestDate: string;
	wettestDate: string;
};

export type SeasonVerdictStats = {
	season: Season;
	year: number;
	actual: ActualSeasonStats;
	normal: SeasonStatValues;
};

function round1(n: number): number {
	return Math.round(n * 10) / 10;
}

function average(values: number[]): number {
	return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function toDateStr(date: Date): string {
	return date.toISOString().slice(0, 10);
}

type RawSeasonStats = SeasonStatValues & { hottestDate: string; coldestDate: string; wettestDate: string };

function statsForRange(
	indexByDate: Map<string, number>,
	time: string[],
	temperature_2m_max: number[],
	temperature_2m_min: number[],
	precipitation_sum: number[],
	start: Date,
	end: Date
): RawSeasonStats | null {
	const indices: number[] = [];
	for (const d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
		const idx = indexByDate.get(toDateStr(d));
		if (idx !== undefined) indices.push(idx);
	}
	if (indices.length === 0) return null;

	let hottestIdx = indices[0];
	let coldestIdx = indices[0];
	let wettestIdx = indices[0];
	for (const i of indices) {
		if (temperature_2m_max[i] > temperature_2m_max[hottestIdx]) hottestIdx = i;
		if (temperature_2m_min[i] < temperature_2m_min[coldestIdx]) coldestIdx = i;
		if (precipitation_sum[i] > precipitation_sum[wettestIdx]) wettestIdx = i;
	}

	return {
		meanTempMax: average(indices.map((i) => temperature_2m_max[i])),
		meanTempMin: average(indices.map((i) => temperature_2m_min[i])),
		totalRainfall: indices.reduce((sum, i) => sum + precipitation_sum[i], 0),
		hottestDay: temperature_2m_max[hottestIdx],
		hottestDate: time[hottestIdx],
		coldestDay: temperature_2m_min[coldestIdx],
		coldestDate: time[coldestIdx],
		wettestDay: precipitation_sum[wettestIdx],
		wettestDate: time[wettestIdx]
	};
}

// Fetches the actual weather for the given season/year, plus the 1991-2020
// climate normal average for the same season, so a forecast verdict can be
// scored against what's typical rather than just what happened.
export async function fetchSeasonVerdictStats(season: Season, year: number): Promise<SeasonVerdictStats> {
	const target = seasonDateRange(season, year);
	const normalStart = seasonDateRange(season, CLIMATE_NORMAL_START_YEAR).start;
	const normalEnd = seasonDateRange(season, CLIMATE_NORMAL_END_YEAR).end;

	const fetchStart = target.start < normalStart ? target.start : normalStart;
	const fetchEnd = target.end > normalEnd ? target.end : normalEnd;

	const params = new URLSearchParams({
		latitude: String(READING_LAT),
		longitude: String(READING_LON),
		start_date: toDateStr(fetchStart),
		end_date: toDateStr(fetchEnd),
		daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
		timezone: 'Europe/London'
	});

	const response = await fetchArchive(`${OPEN_METEO_ARCHIVE_URL}?${params}`);
	assertOpenMeteoOk(response);

	const data = (await response.json()) as OpenMeteoArchiveResponse;
	const { time, temperature_2m_max, temperature_2m_min, precipitation_sum } = data.daily;
	const indexByDate = new Map(time.map((dateStr, i) => [dateStr, i]));

	const actualRaw = statsForRange(
		indexByDate,
		time,
		temperature_2m_max,
		temperature_2m_min,
		precipitation_sum,
		target.start,
		target.end
	);
	if (!actualRaw) throw new Error('No historical data available for this season');

	const normalRaws: RawSeasonStats[] = [];
	for (let normalYear = CLIMATE_NORMAL_START_YEAR; normalYear <= CLIMATE_NORMAL_END_YEAR; normalYear++) {
		const range = seasonDateRange(season, normalYear);
		const raw = statsForRange(
			indexByDate,
			time,
			temperature_2m_max,
			temperature_2m_min,
			precipitation_sum,
			range.start,
			range.end
		);
		if (raw) normalRaws.push(raw);
	}
	if (normalRaws.length === 0) throw new Error('No historical data available for the 1991-2020 climate normal');

	return {
		season,
		year,
		actual: {
			meanTempMax: round1(actualRaw.meanTempMax),
			meanTempMin: round1(actualRaw.meanTempMin),
			totalRainfall: round1(actualRaw.totalRainfall),
			hottestDay: round1(actualRaw.hottestDay),
			hottestDate: actualRaw.hottestDate,
			coldestDay: round1(actualRaw.coldestDay),
			coldestDate: actualRaw.coldestDate,
			wettestDay: round1(actualRaw.wettestDay),
			wettestDate: actualRaw.wettestDate
		},
		normal: {
			meanTempMax: round1(average(normalRaws.map((r) => r.meanTempMax))),
			meanTempMin: round1(average(normalRaws.map((r) => r.meanTempMin))),
			totalRainfall: round1(average(normalRaws.map((r) => r.totalRainfall))),
			hottestDay: round1(average(normalRaws.map((r) => r.hottestDay))),
			coldestDay: round1(average(normalRaws.map((r) => r.coldestDay))),
			wettestDay: round1(average(normalRaws.map((r) => r.wettestDay)))
		}
	};
}
