import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.TEST_URL ?? 'http://127.0.0.1:4321';
const request = (path, headers) => fetch(new URL(path, base), { headers, redirect: 'manual' });
const languages = { pl: '', en: '/en', ru: '/ru', uk: '/ua' };

for (const [lang, prefix] of Object.entries(languages)) {
	for (const suffix of ['', '/instruction']) {
		const path = prefix + suffix || '/';
		test(path, async () => {
			const response = await request(path, { 'Accept-Language': 'pl' });
			assert.equal(response.status, 200);
			const html = await response.text();
			assert.ok(html.includes(`<html lang="${lang}"`));
			assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
			assert.ok(html.includes('ALIAKSANDR8C6M'));
			assert.ok(html.includes('https://flexapp.pl/G3w9xHXiNo2CCCvd9'));
			assert.ok(html.includes(`href="${suffix ? prefix || '/' : prefix + '/instruction'}"`));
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

test('Localized 404 and unknown prefixes', async () => {
	for (const path of ['/ru/unknown', '/fr/instruction']) {
		const response = await request(path);
		assert.equal(response.status, 404);
		const html = await response.text();
		assert.ok(html.includes('noindex'));
		if (path.startsWith('/ru/')) assert.ok(html.includes('lang="ru"'));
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
