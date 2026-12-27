// Preloaded (via NODE_OPTIONS=--import) into the e2e build and preview server.
// Answers WordPress GraphQL requests with fixed content, so e2e doesn't depend
// on the live blog: its host sometimes stalls or serves an HTML page to CI
// runners, which timed out prerendering or turned every page into a 500.
const GRAPHQL_URL = 'https://blog.readingweather.co.uk/graphql';

const featuredImage = {
	node: {
		sourceUrl: '/favicon.png',
		srcSet: '/favicon.png 128w',
		altText: 'Clouds over Reading',
		mediaDetails: { width: 128, height: 128, sizes: [] }
	}
};

const post = {
	id: 'cG9zdDox',
	title: 'Mock forecast',
	slug: 'mock-forecast',
	date: '2026-01-15T09:00:00',
	modified: '2026-01-15T09:00:00',
	excerpt: '<p>A mild week ahead.</p>',
	content: '<p>A mild week ahead for Reading.</p>',
	featuredImage,
	comments: { nodes: [] }
};

const page = {
	title: 'Mock page',
	slug: 'mock-page',
	content: '<p>Mock page content.</p>',
	seo: { description: 'Mock description', opengraphDescription: 'Mock description' },
	featuredImage
};

function resolveQuery({ query, variables }) {
	if (/\bpostBy\(/.test(query)) {
		return { data: { postBy: variables.slug === post.slug ? post : null } };
	}
	if (/\bpage\(/.test(query)) return { data: { page } };
	if (/\bposts\(/.test(query)) return { data: { posts: { nodes: [post] } } };
	return { errors: [{ message: 'No e2e mock for this query: add one to e2e/mock-wordpress.mjs' }] };
}

const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
	const url = input instanceof Request ? input.url : String(input);
	if (url !== GRAPHQL_URL) return realFetch(input, init);
	return Response.json(resolveQuery(await new Request(input, init).json()));
};
