// Language helpers for the public site. No server-only code here: client components use these too.
import { dictionary } from './dictionary';

export const BN_PREFIX = '/bn';

export const getUi = (lang) => dictionary[lang === 'bn' ? 'bn' : 'en'];

/** The language a URL path is in: /bn and /bn/... are Bangla, everything else is English. */
export const langFromPath = (pathname = '/') => (pathname === BN_PREFIX || pathname.startsWith(`${BN_PREFIX}/`) ? 'bn' : 'en');

/** "/case-studies" -> "/bn/case-studies" for Bangla; unchanged for English. Query strings pass through. */
export function localePath(lang, path = '/') {
  if (lang !== 'bn') return path;
  if (path === '/') return BN_PREFIX;
  if (path.startsWith('/?')) return `${BN_PREFIX}${path.slice(1)}`;
  return `${BN_PREFIX}${path.startsWith('/') ? path : `/${path}`}`;
}

/** "/bn/case-studies/x" -> "/case-studies/x". */
export function stripLang(pathname = '/') {
  if (pathname === BN_PREFIX) return '/';
  return pathname.startsWith(`${BN_PREFIX}/`) ? pathname.slice(BN_PREFIX.length) : pathname;
}

/** Sector pages are English only for now; their language toggle goes to the Bangla archive instead. */
export const isSectorPage = (pathname = '/') => pathname.startsWith('/sectors/');

/** Pages the language toggle is shown on: those in both languages, plus sector pages. */
export function isMirrored(pathname = '/') {
  const p = stripLang(pathname);
  return isSectorPage(pathname) || p === '/' || p === '/about' || p === '/case-studies' || p.startsWith('/case-studies/');
}

/** The same page in the other language (for a sector page, the Bangla archive). */
export const counterpartPath = (pathname = '/') =>
  isSectorPage(pathname) ? localePath('bn', '/case-studies') : (langFromPath(pathname) === 'bn' ? stripLang(pathname) : localePath('bn', pathname));

/** Label for one of the fixed lists (sector, failure category, city, outcome). Unknown values stay as they are. */
export const label = (ui, group, value) => ui[group]?.[value] ?? value;

const filled = (v) => typeof v === 'string' && v.trim() !== '';
export const PUBLIC_TRANSLATION_STATUSES = ['machine-draft', 'reviewed'];

/** True when the API handed us usable Bangla for this case study (status machine-draft or reviewed). */
export const hasBangla = (cs) => PUBLIC_TRANSLATION_STATUSES.includes(cs?.translationStatus);

/**
 * One field, in the reader's language. Bangla when it exists, otherwise the English text with `englishOnly: true`
 * (so the page can show a small "English only" note instead of a blank).
 */
export function pick(lang, english, bangla, bnActive) {
  if (lang === 'bn' && bnActive && filled(bangla)) return { text: bangla, englishOnly: false };
  return { text: english ?? '', englishOnly: lang === 'bn' && filled(english) };
}

/** A case study document shaped for the page language. English returns the text as is, with no flags. */
export function localizeCaseStudy(cs, lang) {
  const bnActive = lang === 'bn' && hasBangla(cs);
  const p = (en, bn) => pick(lang, en, bn, bnActive);
  return {
    bnActive,
    translationStatus: cs.translationStatus ?? 'none',
    name: p(cs.name, cs.name_bn),
    tagline: p(cs.tagline, cs.tagline_bn),
    section: (key) => p(cs.sections?.[key], cs.sections?.[`${key}_bn`]),
    failureReasons: (cs.failureReasons ?? []).map((r) => ({ category: r.category, summary: p(r.summary, r.summary_bn) })),
    timeline: (cs.timeline ?? []).map((t) => ({ year: t.year, month: t.month, event: p(t.event, t.event_bn) })),
    lessons: (cs.lessons ?? []).map((l, i) => p(l, cs.lessons_bn?.[i])),
  };
}

/** Name and tagline for a list card, in the page language (falls back to English quietly). */
export function cardText(cs, lang) {
  const bnActive = lang === 'bn' && hasBangla(cs);
  return {
    name: pick(lang, cs.name, cs.name_bn, bnActive).text,
    tagline: pick(lang, cs.tagline, cs.tagline_bn, bnActive).text,
    machineDraft: bnActive && cs.translationStatus === 'machine-draft' && filled(cs.name_bn),
  };
}
