import en from './messages/en.json';
import pl from './messages/pl.json';
import ru from './messages/ru.json';
import ua from './messages/ua.json';

export const messages = { en, pl, ru, ua };
export type Locale = keyof typeof messages;
export const locales = Object.keys(messages) as Locale[];
export const pages = ['home', 'instruction'] as const;
export type Page = (typeof pages)[number];

export function language(locale: Locale) {
	return locale === 'ua' ? 'uk' : locale;
}

export function pathFor(locale: Locale, page: Page, explicit = false) {
	const prefix = locale === 'pl' && !explicit ? '' : '/' + locale;
	return (prefix + (page === 'home' ? '' : '/instruction')) || '/';
}

export function isLocale(value?: string): value is Locale {
	return !!value && Object.hasOwn(messages, value);
}

export function preferredLocale(cookie: string | undefined, header: string | null): Locale {
	if (isLocale(cookie)) return cookie;

	let best: Locale = 'pl';
	let weight = 0;
	for (const entry of header?.split(',') ?? []) {
		const [tag, q = '1'] = entry.trim().toLowerCase().split(/\s*;\s*q=/);
		const code = tag.split('-')[0];
		const locale = code === 'uk' ? 'ua' : code;
		if (isLocale(locale) && Number(q) > weight && Number(q) <= 1) {
			best = locale;
			weight = Number(q);
		}
	}
	return best;
}
