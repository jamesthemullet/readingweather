import type { Handle } from '@sveltejs/kit/hooks';

const securityHeaders = {
	// Prevent this site from being embedded in iframes on other origins (clickjacking)
	'X-Frame-Options': 'SAMEORIGIN',

	// Stop browsers from MIME-sniffing the content type
	'X-Content-Type-Options': 'nosniff',

	// Only send origin (no path) in the Referer header for cross-origin requests
	'Referrer-Policy': 'strict-origin-when-cross-origin',

	// Restrict access to powerful browser APIs
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',

	// Force HTTPS for this origin (and its subdomains) for two years, including on
	// the very first visit, rather than relying solely on the hosting platform to set it
	'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',

	// Content Security Policy
	// Notes on unsafe-inline for scripts: the Google Tag Manager snippet injected via
	// <svelte:head> in analytics.svelte is an inline script. Removing unsafe-inline
	// would require threading a nonce through to that script — a future improvement.
	'Content-Security-Policy': [
		"default-src 'self'",

		// Scripts: own origin + Google Analytics/GTM + AdSense + Cloudflare Web Analytics
		// unsafe-inline is required by the GTM initialisation snippet
		"script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://pagead2.googlesyndication.com https://www.google-analytics.com https://googleads.g.doubleclick.net https://static.cloudflareinsights.com",

		// Styles: own origin; unsafe-inline needed for Svelte's scoped styles
		"style-src 'self' 'unsafe-inline'",

		// Images: own origin, data URIs (inline images), WordPress media, ad networks
		"img-src 'self' data: https://blog.readingweather.co.uk https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://www.google.com https://www.gstatic.com",

		// Fonts: own origin only (fonts are self-hosted)
		"font-src 'self'",

		// Frames: Ko-Fi donation widget + AdSense ad iframes
		"frame-src https://ko-fi.com https://googleads.g.doubleclick.net https://tpc.googlesyndication.com",

		// Fetch/XHR: own origin + WordPress GraphQL backend + Analytics beacons
		"connect-src 'self' https://cloudflareinsights.com https://blog.readingweather.co.uk https://www.google-analytics.com https://stats.g.doubleclick.net https://region1.google-analytics.com https://archive-api.open-meteo.com",

		// Disallow <object>, <embed>, <applet>
		"object-src 'none'",

		// Restrict <base> tag to same origin
		"base-uri 'self'",

		// Limit where forms can be submitted
		"form-action 'self' https://blog.readingweather.co.uk"
	].join('; ')
};

// Cloudflare's edge cache for this data centre. Workers don't cache rendered pages on their own,
// so without this every page view would re-run the server code (and the upstream API calls).
// Undefined outside Cloudflare (Node, tests, vite dev), where caching is simply skipped.
function edgeCache(): Cache | undefined {
	return (globalThis as { caches?: { default?: Cache } }).caches?.default;
}

export const handle: Handle = async ({ event, resolve }) => {
	const cache = event.request.method === 'GET' ? edgeCache() : undefined;
	if (cache) {
		const cached = await cache.match(event.request);
		if (cached) return cached;
	}

	const response = await resolve(event);
	const { pathname } = event.url;

	for (const [header, value] of Object.entries(securityHeaders)) {
		response.headers.set(header, value);
	}

	// Dynamic pages: short-lived CDN cache so fresh content gets through
	if (pathname === '/') {
		response.headers.set('cache-control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=60');
	} else if (pathname === '/seasonal-forecasts') {
		response.headers.set('cache-control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=300');
	} else if (pathname === '/archives') {
		response.headers.set('cache-control', 'public, max-age=600, s-maxage=600, stale-while-revalidate=120');
	} else if (/^\/[^/]+$/.test(pathname) && !pathname.startsWith('/api')) {
		// Individual post pages and named routes not handled above. Only set if the load
		// function hasn't already provided a more specific header (e.g. /gallery sets max-age=3600).
		if (!response.headers.get('cache-control')) {
			response.headers.set('cache-control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=60');
		}
	}
	// /about, /useful-links, /photographs are prerendered and served as static files

	// Store successful responses that allow shared caching; the Cache API honours s-maxage.
	if (cache && response.status === 200 && /s-maxage=\d+/.test(response.headers.get('cache-control') ?? '')) {
		await cache.put(event.request, response.clone());
	}

	return response;
};
