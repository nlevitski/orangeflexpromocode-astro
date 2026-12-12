import type { APIRoute } from 'astro';
import { language, locales, pages, pathFor } from '../i18n';

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
	const entries = pages.flatMap((page) => {
		const urls = locales.map((locale) => ({
			lang: language(locale),
			url: new URL(pathFor(locale, page), site).href,
		}));
		const alternates = urls.map(({ lang, url }) =>
			`<xhtml:link rel="alternate" hreflang="${lang}" href="${url}"/>`
		).join('\n');
		return urls.map(({ url }) =>
			`<url><loc>${url}</loc>\n${alternates}\n<priority>${page === 'home' ? 1 : 0.8}</priority></url>`
		);
	});

	return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join('\n')}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
