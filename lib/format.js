import { localePath } from '@/lib/i18n';

const usdCompact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
const usdFull = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('en-US');
const dateFormats = new Map();
const dateLong = (locale) => {
  if (!dateFormats.has(locale)) dateFormats.set(locale, new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }));
  return dateFormats.get(locale);
};

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const formatUsdCompact = (n) => (n == null ? null : usdCompact.format(n));
export const formatUsd = (n) => (n == null ? null : usdFull.format(n));
export const formatNumber = (n) => (n == null ? null : num.format(n));
/** Long date in the reader's language: pass ui.dateLocale ("en-GB" by default). */
export const formatDate = (d, locale = 'en-GB') => (d ? dateLong(locale).format(new Date(d)) : null);
export const isoDate = (d) => (d ? new Date(d).toISOString() : undefined);

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "2016–2021 · 5 years" (whatever parts are known). Pass the dictionary (`ui`) for Bangla. */
export function yearsSpan(g = {}, ui) {
  const { foundedYear: from, shutDownYear: to, lifespanYears: life } = g;
  const range = from && to ? `${from}–${to}` : from ? `${from}–` : to ? `–${to}` : null;
  const span = life != null ? (ui ? ui.years(life) : plural(life, 'year')) : null;
  return [range, span].filter(Boolean).join(' · ') || null;
}

/** Source dates are free text ("2021", "2021-05", "2021-05-14"); show them nicely when we can. */
export function formatLooseDate(s, months = MONTHS) {
  if (!s) return null;
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(s.trim());
  if (!m) return s;
  const [, y, mo, d] = m;
  if (d) return `${Number(d)} ${months[Number(mo) - 1]} ${y}`;
  if (mo) return `${months[Number(mo) - 1]} ${y}`;
  return y;
}

/** Plain-text excerpt from Markdown for meta descriptions. */
export function excerpt(markdown, max = 160) {
  if (!markdown) return '';
  const text = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)]\([^)]*\)/g, '$1')
    .replace(/^>\s?/gm, '')
    .replace(/[#*_`~|]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  // Cut on whole characters: slicing Bangla in the middle of a letter cluster would leave a broken glyph.
  let cut = text.slice(0, max - 1);
  if (typeof Intl.Segmenter === 'function') {
    const parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)];
    cut = parts.slice(0, max - 1).map((p) => p.segment).join('');
  }
  return `${cut.replace(/\s+\S*$/, '')}…`;
}

export const reasonHref = (category, lang = 'en') => `${localePath(lang, '/case-studies')}?reason=${encodeURIComponent(category)}`;
export const sectorHref = (sector, lang = 'en') => `${localePath(lang, '/case-studies')}?sector=${encodeURIComponent(sector)}`;
