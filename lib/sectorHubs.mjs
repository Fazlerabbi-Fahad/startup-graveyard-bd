// Everything the /sectors/<slug> pages say, worked out from published case studies. Pure functions, so they run on
// the server and under `node --test`. The sentences are fixed templates: no claim here comes from anywhere else.
import { buildGrid, isRanked } from './heatmap.mjs';

/** A sector gets its own page once it has this many published cases. */
export const MIN_HUB_CASES = 3;
/** Known funding is shown only when at least this many cases in the sector have a figure. */
export const MIN_FUNDING_CASES = 3;
/** The catch-all sector (never gets a page) and the catch-all cause (always listed last). */
const OTHER = 'Other';
/** Most causes named in the summary. */
const MAX_NAMED = 4;

// How each sector reads in "Why ___ startups die in Bangladesh", and its Industry answer in the risk checker's URL.
// A sector missing here still gets a page, under its own name; the checker ignores answers it doesn't know.
const SECTORS = {
  Fintech: { name: 'fintech' },
  eCommerce: { name: 'e-commerce', industry: 'ecom' },
  Logistics: { name: 'logistics', industry: 'logistics' },
  Mobility: { name: 'ride-sharing and mobility', industry: 'mobility' },
  Edtech: { name: 'edtech' },
  Healthtech: { name: 'healthtech' },
  Foodtech: { name: 'food tech' },
  Agritech: { name: 'agritech' },
  Media: { name: 'media', industry: 'media' },
  'Internet search': { name: 'internet search', industry: 'search' },
  'Online classifieds': { name: 'online classifieds', industry: 'classifieds' },
  'Food Delivery': { name: 'food delivery', industry: 'food' },
  Travel: { name: 'travel' },
  Proptech: { name: 'property tech' },
  SaaS: { name: 'SaaS', industry: 'saas' },
};

/**
 * @typedef {import('./heatmap.mjs').ArchiveCase & { status: string, updatedAt?: string, fundingAmountUSD?: number | null }} HubCase
 * @typedef {{ category: string, label: string, slugs: string[], count: number, primary: number }} HubCause
 * @typedef {{ sector: string, slug: string, path: string, name: string, cases: HubCase[], total: number, causes: HubCause[], ranked: number,
 *   years: { from: number | null, to: number | null, known: number }, funding: { usd: number, cases: number } | null, updatedAt?: string }} Hub
 */

/** "Food Delivery" -> "food-delivery" */
export const sectorSlug = (sector) =>
  sector
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const sectorName = (sector) => SECTORS[sector]?.name ?? sector;

/** "ride-sharing and mobility" -> "Ride-sharing and Mobility" */
export const titleCase = (text) => text.replace(/(^| )(?!and )(\p{L})/gu, (_, space, letter) => space + letter.toUpperCase());

/** The risk checker with the sector's Industry answer already picked, where it has one. */
export const riskCheckerHref = (sector) => `/risk-checker${SECTORS[sector]?.industry ? `?industry=${SECTORS[sector].industry}` : ''}`;

/** Most cases first, then A to Z, with "Other" always last. Counts are the archive heatmap's own, so they can't disagree. */
function rankCauses(sector, cases) {
  const all = buildGrid(cases).cells[sector] ?? {};
  const primary = buildGrid(cases, { primaryOnly: true }).cells[sector] ?? {};
  return Object.entries(all)
    .map(([category, slugs]) => ({
      category,
      label: category === OTHER ? 'Other documented causes' : category,
      slugs,
      count: slugs.length,
      primary: primary[category]?.length ?? 0,
    }))
    .sort((a, b) => (a.category === OTHER) - (b.category === OTHER) || b.count - a.count || a.category.localeCompare(b.category));
}

/** Newest shutdown first; unknown years last. Ties keep the order they came in. */
const byShutdown = (a, b) => (b.atAGlance.shutDownYear ?? -Infinity) - (a.atAGlance.shutDownYear ?? -Infinity) || 0;

/** @returns {Hub} */
function buildHub(sector, unsorted) {
  const cases = [...unsorted].sort(byShutdown);
  const years = cases.map((c) => c.atAGlance.shutDownYear).filter(Boolean);
  const funded = cases.map((c) => c.fundingAmountUSD).filter((usd) => usd > 0);
  const slug = sectorSlug(sector);
  return {
    sector,
    slug,
    path: `/sectors/${slug}`,
    name: sectorName(sector),
    cases,
    total: cases.length,
    causes: rankCauses(sector, cases),
    ranked: cases.filter(isRanked).length,
    years: { from: years.at(-1) ?? null, to: years[0] ?? null, known: years.length },
    funding: funded.length >= MIN_FUNDING_CASES ? { usd: funded.reduce((a, b) => a + b, 0), cases: funded.length } : null,
    updatedAt: cases.map((c) => c.updatedAt ?? '').sort().at(-1) || undefined,
  };
}

/**
 * The sectors that get a page, biggest first. The API only sends published cases; checked again here because a draft
 * must never be shown or counted.
 * @param {HubCase[]} cases
 * @returns {Hub[]}
 */
export function buildHubs(cases) {
  const bySector = new Map();
  for (const c of cases) {
    const sector = c.atAGlance?.sector;
    if (c.status !== 'published' || !sector || sector === OTHER) continue;
    bySector.set(sector, [...(bySector.get(sector) ?? []), c]);
  }
  return [...bySector]
    .filter(([, list]) => list.length >= MIN_HUB_CASES)
    .map(([sector, list]) => buildHub(sector, list))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
const casesWord = (n) => `${n} ${n === 1 ? 'case' : 'cases'}`;

/**
 * The most common causes, without "Other". Causes tied on the same count are taken together or not at all, so the
 * summary never picks one of them by accident. Causes found in a single case aren't "common".
 */
export function commonCauses({ causes }, max = MAX_NAMED) {
  const named = causes.filter((c) => c.category !== OTHER && c.count > 1);
  const out = [];
  for (const count of new Set(named.map((c) => c.count))) {
    const tied = named.filter((c) => c.count === count);
    if (out.length + tied.length > max) break;
    out.push(...tied);
  }
  return out;
}

function yearsSentence({ total, years: { from, to, known } }) {
  const missing = total - known;
  if (!known) return 'None of them has a confirmed shutdown year.';
  const gap = missing ? `; ${casesWord(missing)} ${missing === 1 ? 'has' : 'have'} no confirmed shutdown year` : '';
  if (from !== to) return `Recorded shutdown years run from ${from} to ${to}${gap}.`;
  return missing ? `The only recorded shutdown year is ${from}${gap}.` : `All of them record ${from} as the shutdown year.`;
}

function causesSentence(hub) {
  const common = commonCauses(hub);
  if (common.length) {
    const items = list(common.map((c) => `${c.label} (${c.count} of ${hub.total})`));
    return `The most common named ${common.length === 1 ? 'cause is' : 'causes are'} ${items}.`;
  }
  const named = hub.causes.filter((c) => c.category !== OTHER);
  if (!named.length) return '';
  if (named[0].count === 1) return 'No named cause appears in more than one case.';
  const tied = named.filter((c) => c.count === named[0].count).length;
  return `No single cause stands out: ${tied} named causes each appear in ${named[0].count} of ${hub.total} cases.`;
}

/** Two or three sentences for the top of the page. */
export const hubSummary = (hub) =>
  [`This page covers ${hub.total} published case studies of ${hub.name} startups in Bangladesh.`, yearsSentence(hub), causesSentence(hub)]
    .filter(Boolean)
    .join(' ');

export const hubHeading = (hub) => `Why ${hub.name} startups die in Bangladesh`;
export const hubTitle = (hub) => `Why ${titleCase(hub.name)} Startups Fail in Bangladesh: ${hub.total} Case Studies`;

export function hubDescription(hub) {
  const top = commonCauses(hub).filter((c, _, all) => c.count === all[0].count);
  const named = top.length && top.length < 3 ? ` Most common ${top.length === 1 ? 'cause' : 'causes'}: ${list(top.map((c) => c.label))} (${top[0].count} of ${hub.total}).` : '';
  return `Why ${hub.name} startups fail in Bangladesh, based on ${hub.total} published case studies.${named}`;
}
