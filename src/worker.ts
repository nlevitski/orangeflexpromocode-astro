import { isLocale, pathFor, preferredLocale } from './routing.ts';

interface Env {
	ASSETS: { fetch(request: Request): Promise<Response> };
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		if (request.method !== 'GET' && request.method !== 'HEAD') {
			return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
		}

		const url = new URL(request.url);
		const path = url.pathname.replace(/\/+$/, '');
		const first = path.split('/')[1];
		const prefix = isLocale(first) ? first : undefined;
		const slug = prefix ? path.slice(prefix.length + 1) : path;
		const cookie = request.headers.get('Cookie')?.match(/(?:^|;\s*)NEXT_LOCALE=([^;]+)/)?.[1];
		const locale = prefix ?? preferredLocale(cookie, request.headers.get('Accept-Language'));
		const page = slug === '' ? 'home' : slug === '/instruction' ? 'instruction' : '404';
		const canonical = pathFor(locale, page);

		// Browser preferences and Set-Cookie must never be shared between visitors.
		const headers = new Headers({
			'Cache-Control': 'private, no-store',
			Vary: 'Accept-Language, Cookie',
		});
		if (url.hostname.endsWith('.workers.dev')) {
			headers.set('X-Robots-Tag', 'noindex');
		}
		if (page !== '404' && prefix && prefix !== cookie) {
			headers.set('Set-Cookie', `NEXT_LOCALE=${locale}; Path=/; SameSite=Lax`);
		}
		if (page !== '404' && canonical !== url.pathname) {
			headers.set('Location', canonical + url.search);
			return new Response(null, { status: 307, headers });
		}

		// The ASSETS binding reads the prebuilt HTML without re-entering this Worker.
		url.pathname = canonical;
		const asset = await env.ASSETS.fetch(new Request(url, { method: request.method }));
		if (!asset.ok) return asset;

		const response = new Response(asset.body, {
			status: page === '404' ? 404 : asset.status,
			headers: asset.headers,
		});
		headers.forEach((value, name) => response.headers.set(name, value));
		return response;
	},
};
