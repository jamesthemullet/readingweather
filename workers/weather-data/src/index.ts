import { fetchDailyHistory } from './archive';

export type Env = {
	WEATHER_DATA: KVNamespace;
};

export const KV_KEY = 'daily-history';

export type StoredSnapshot = {
	generatedAt: string;
	records: Awaited<ReturnType<typeof fetchDailyHistory>>;
};

async function refreshSnapshot(env: Env): Promise<void> {
	const records = await fetchDailyHistory();
	const snapshot: StoredSnapshot = { generatedAt: new Date().toISOString(), records };
	await env.WEATHER_DATA.put(KV_KEY, JSON.stringify(snapshot));
}

export default {
	async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
		ctx.waitUntil(refreshSnapshot(env));
	},

	async fetch(_request: Request, env: Env): Promise<Response> {
		const snapshot = await env.WEATHER_DATA.get(KV_KEY);

		if (!snapshot) {
			return new Response('Snapshot not generated yet', { status: 503 });
		}

		return new Response(snapshot, {
			headers: {
				'content-type': 'application/json',
				// The archive only gains new days once a day, so a day-long cache is safe.
				'cache-control': 'public, max-age=86400'
			}
		});
	}
} satisfies ExportedHandler<Env>;
