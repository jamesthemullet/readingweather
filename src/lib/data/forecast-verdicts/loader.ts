import type { ForecastVerdict } from './types';

const verdicts = import.meta.glob<ForecastVerdict>('./*.json', {
	eager: true,
	import: 'default'
});

export function getForecastVerdict(slug: string): ForecastVerdict | undefined {
	return verdicts[`./${slug}.json`];
}
