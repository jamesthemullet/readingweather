<script lang="ts">
	import type { ForecastVerdict } from '$lib/data/forecast-verdicts/types';

	type Props = {
		verdict: ForecastVerdict | null | undefined;
	};

	const { verdict }: Props = $props();

	const rows = $derived(
		verdict
			? [
					{ label: 'Mean high', unit: '°C', actual: verdict.stats.actual.meanTempMax, normal: verdict.stats.normal.meanTempMax },
					{ label: 'Mean low', unit: '°C', actual: verdict.stats.actual.meanTempMin, normal: verdict.stats.normal.meanTempMin },
					{ label: 'Total rainfall', unit: 'mm', actual: verdict.stats.actual.totalRainfall, normal: verdict.stats.normal.totalRainfall },
					{ label: 'Hottest day', unit: '°C', actual: verdict.stats.actual.hottestDay, normal: verdict.stats.normal.hottestDay },
					{ label: 'Coldest day', unit: '°C', actual: verdict.stats.actual.coldestDay, normal: verdict.stats.normal.coldestDay },
					{ label: 'Wettest day', unit: 'mm', actual: verdict.stats.actual.wettestDay, normal: verdict.stats.normal.wettestDay }
				]
			: []
	);
</script>

{#if verdict}
	<section class="forecast-verdict" aria-labelledby="forecast-verdict-heading">
		<h2 id="forecast-verdict-heading">How did it go?</h2>
		<p class="score">Score: <strong>{verdict.score}/10</strong></p>
		<p class="headline">{verdict.headline}</p>
		<p class="verdict-text">{verdict.verdict}</p>
		<table class="verdict-stats">
			<caption>Actual vs. 1991–2020 average for {verdict.season} {verdict.year}</caption>
			<thead>
				<tr>
					<th scope="col">Metric</th>
					<th scope="col">Actual</th>
					<th scope="col">Average</th>
				</tr>
			</thead>
			<tbody>
				{#each rows as row (row.label)}
					<tr>
						<th scope="row">{row.label}</th>
						<td>{row.actual}{row.unit}</td>
						<td>{row.normal}{row.unit}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="verdict-note">
			This verdict was written by Claude, checked against the actual weather data before publishing.
		</p>
	</section>
{/if}
