import { label } from '@/lib/i18n';

// Archive filters live in the URL. This normalises them against the taxonomies.
export const FILTER_KEYS = ['q', 'sector', 'reason', 'city', 'year'];

const FIRST_YEAR = 2005;
export const yearOptions = () => {
  const now = new Date().getFullYear();
  return Array.from({ length: now - FIRST_YEAR + 1 }, (_, i) => String(now - i));
};

/** Keep only known keys and valid values. */
export function parseFilters(raw, tax) {
  const pick = (k) => {
    const v = raw?.[k];
    return (Array.isArray(v) ? v[0] : v)?.toString().trim() ?? '';
  };
  const out = {};
  const q = pick('q').slice(0, 200);
  if (q) out.q = q;
  if (tax.sectors.includes(pick('sector'))) out.sector = pick('sector');
  if (tax.failureCategories.includes(pick('reason'))) out.reason = pick('reason');
  if (tax.cities.includes(pick('city'))) out.city = pick('city');
  if (/^\d{4}$/.test(pick('year'))) out.year = pick('year');
  return out;
}

export const toQueryString = (filters) => {
  const p = new URLSearchParams();
  for (const k of FILTER_KEYS) if (filters[k]) p.set(k, filters[k]);
  const s = p.toString();
  return s ? `?${s}` : '';
};

/** Short text for page titles ("Fintech in Dhaka · Competition"). Pass the dictionary (`ui`) for Bangla. */
export function describeFilters(f, ui) {
  const lbl = (group, v) => (ui ? label(ui, group, v) : v);
  const d = ui?.archive.describe ?? { in: (c) => `in ${c}`, reason: (r) => `· ${r}`, year: (y) => `· shut down ${y}` };
  const parts = [];
  if (f.sector) parts.push(lbl('sectors', f.sector));
  if (f.city) parts.push(d.in(lbl('cities', f.city)));
  if (f.reason) parts.push(d.reason(lbl('categories', f.reason)));
  if (f.year) parts.push(d.year(f.year));
  return parts.join(' ');
}
