export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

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

export type ForecastVerdictStats = {
	actual: ActualSeasonStats;
	normal: SeasonStatValues;
};

export type ForecastVerdict = {
	slug: string;
	season: Season;
	year: number;
	score: number;
	headline: string;
	verdict: string;
	stats: ForecastVerdictStats;
	generatedAt: string;
};
