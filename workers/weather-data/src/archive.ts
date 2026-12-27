// Reading, UK — kept in sync with src/lib/api/openMeteo.ts in the main site.
export const READING_LAT = 51.4543;
export const READING_LON = -0.9781;

export const ARCHIVE_START_DATE = '1940-01-01';

export const OPEN_METEO_ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

const DAILY_PARAMS = [
	'temperature_2m_max',
	'temperature_2m_min',
	'precipitation_sum',
	'sunshine_duration',
	'daylight_duration',
	'wind_speed_10m_max',
	'weather_code'
].join(',');

export type DailyRecord = {
	date: string;
	tempMax: number | null;
	tempMin: number | null;
	precipitationSum: number | null;
	sunshineDuration: number | null;
	daylightDuration: number | null;
	windSpeedMax: number | null;
	weatherCode: number | null;
};

type OpenMeteoArchiveResponse = {
	daily: {
		time: string[];
		temperature_2m_max: (number | null)[];
		temperature_2m_min: (number | null)[];
		precipitation_sum: (number | null)[];
		sunshine_duration: (number | null)[];
		daylight_duration: (number | null)[];
		wind_speed_10m_max: (number | null)[];
		weather_code: (number | null)[];
	};
};

export function buildArchiveUrl(endDate: string): string {
	const params = new URLSearchParams({
		latitude: String(READING_LAT),
		longitude: String(READING_LON),
		start_date: ARCHIVE_START_DATE,
		end_date: endDate,
		daily: DAILY_PARAMS,
		timezone: 'Europe/London'
	});
	return `${OPEN_METEO_ARCHIVE_URL}?${params}`;
}

// Open-Meteo's archive only gains new days once a day, so yesterday is the
// latest day guaranteed to be fully settled.
export function yesterdayDateString(now: Date): string {
	const yesterday = new Date(now);
	yesterday.setUTCDate(yesterday.getUTCDate() - 1);
	return yesterday.toISOString().slice(0, 10);
}

export function parseArchiveResponse(data: OpenMeteoArchiveResponse): DailyRecord[] {
	const {
		time,
		temperature_2m_max,
		temperature_2m_min,
		precipitation_sum,
		sunshine_duration,
		daylight_duration,
		wind_speed_10m_max,
		weather_code
	} = data.daily;

	return time.map((date, i) => ({
		date,
		tempMax: temperature_2m_max[i] ?? null,
		tempMin: temperature_2m_min[i] ?? null,
		precipitationSum: precipitation_sum[i] ?? null,
		sunshineDuration: sunshine_duration[i] ?? null,
		daylightDuration: daylight_duration[i] ?? null,
		windSpeedMax: wind_speed_10m_max[i] ?? null,
		weatherCode: weather_code[i] ?? null
	}));
}

export async function fetchDailyHistory(now: Date = new Date()): Promise<DailyRecord[]> {
	const response = await fetch(buildArchiveUrl(yesterdayDateString(now)));
	if (!response.ok) throw new Error(`Open-Meteo error: ${response.status}`);

	const data = (await response.json()) as OpenMeteoArchiveResponse;
	return parseArchiveResponse(data);
}
