import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../src/worker.ts';

const base = process.env.TEST_URL ?? 'https://preview.workers.dev';
const languages = { pl: '', en: '/en', ru: '/ru', uk: '/ua' };

// Exercise the actual build without a server, or test a deployed Worker via TEST_URL.
const assets = {
	async fetch(request) {
		const { pathname } = new URL(request.url);
		const file = pathname === '/' ? '/index.html' : pathname + '.html';
		const body = await readFile(new URL('../dist' + file, import.meta.url));
		return new Response(request.method === 'HEAD' ? null : body);
	},
};

async function request(path, headers, method = 'GET') {
	const req = new Request(new URL(path, base), { method, headers, redirect: 'manual' });
	if (process.env.TEST_URL) return fetch(req);
	if (path === '/robots.txt' || path === '/sitemap.xml') {
		return new Response(await readFile(new URL('../dist' + path, import.meta.url)));
	}
	return worker.fetch(req, { ASSETS: assets });
}

for (const [lang, prefix] of Object.entries(languages)) {
	for (const suffix of ['', '/instruction']) {
		const path = prefix + suffix || '/';
		test(path, async () => {
			const response = await request(path, { 'Accept-Language': 'pl' });
			assert.equal(response.status, 200);
			assert.match(response.headers.get('cache-control'), /no-store/);
			if (new URL(base).hostname.endsWith('.workers.dev')) {
				assert.equal(response.headers.get('x-robots-tag'), 'noindex');
			}
			const html = await response.text();
			assert.ok(html.includes(`<html lang="${lang}"`));
			assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
			assert.ok(html.includes('ALIAKSANDR8C6M'));
			assert.ok(html.includes('https://flexapp.pl/G3w9xHXiNo2CCCvd9'));
			assert.ok(html.includes(`href="${suffix ? prefix || '/' : prefix + '/instruction'}"`));
			if (prefix) {
				assert.ok(html.includes(`href="/pl${suffix}"`));
				assert.ok(response.headers.get('set-cookie').includes('NEXT_LOCALE=' + prefix.slice(1)));
			}
			assert.equal((html.match(/rel="alternate"/g) ?? []).length, 5);
			assert.equal(new URL(html.match(/rel="canonical" href="([^"]+)"/)[1]).pathname, path);
			if (suffix) {
				assert.ok(html.includes('id="instruction"'));
				assert.ok(html.includes('https://telegra.ph/'));
			}
		});
	}
}

test('Browser locale, saved preference, explicit Polish selection and query string', async () => {
	const headers = { 'Accept-Language': 'de,uk-UA;q=0.9,en;q=0.5' };
	const first = await request('/instruction?ref=qr', headers);
	assert.equal(first.status, 307);
	assert.equal(first.headers.get('location'), '/ua/instruction?ref=qr');
	headers.cookie = 'NEXT_LOCALE=ru';
	assert.equal((await request('/', headers)).headers.get('location'), '/ru');
	const polish = await request('/pl/instruction', headers);
	assert.equal(polish.headers.get('location'), '/instruction');
	assert.match(polish.headers.get('set-cookie'), /NEXT_LOCALE=pl/);
	headers.cookie = 'NEXT_LOCALE=pl';
	assert.equal((await request('/instruction', headers)).status, 200);
});

test('Explicit locale overrides cookie, preserves query and accepts HEAD', async () => {
	const response = await request('/en/instruction/?ref=qr', { cookie: 'a=1; NEXT_LOCALE=ru' });
	assert.equal(response.status, 307);
	assert.equal(response.headers.get('location'), '/en/instruction?ref=qr');
	assert.match(response.headers.get('set-cookie'), /NEXT_LOCALE=en/);
	const head = await request('/en', { cookie: 'a=1; NEXT_LOCALE=en' }, 'HEAD');
	assert.equal(head.status, 200);
	assert.equal(head.headers.get('set-cookie'), null);
	assert.equal(await head.text(), '');
});

test('Invalid saved language, q=0 and unsupported languages fall back to Polish', async () => {
	const result = await request('/', { cookie: 'NEXT_LOCALE=xx', 'accept-language': 'fr,ru;q=0' });
	assert.equal(result.status, 200);
	assert.match(await result.text(), /<html lang="pl"/);
});

test('Localized 404 and unknown prefixes', async () => {
	for (const [path, lang] of Object.entries({
		'/ru/unknown': 'ru', '/ua/unknown': 'uk', '/pl/unknown': 'pl', '/fr/instruction': 'en',
	})) {
		const response = await request(path, { 'Accept-Language': 'en' });
		assert.equal(response.status, 404);
		const html = await response.text();
		assert.ok(html.includes('noindex'));
		assert.ok(html.includes(`lang="${lang}"`));
	}
});

test('Robots points to the sitemap with all eight URLs', async () => {
	const robots = await (await request('/robots.txt')).text();
	const sitemap = new URL(robots.match(/Sitemap: (\S+)/)[1]);
	assert.equal(sitemap.pathname, '/sitemap.xml');
	const xml = await (await request(sitemap.pathname)).text();
	const urls = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]);
	const expected = Object.values(languages).flatMap((prefix) =>
		[prefix || '/', prefix + '/instruction'].map((path) => sitemap.origin + path)
	);
	assert.deepEqual(urls.sort(), expected.sort());
});
