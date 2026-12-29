import 'server-only';
import { cleanRiskData } from './riskChecker/clean.mjs';
import { causeWeight } from './heatmap.mjs';
import { capQuery } from './search.mjs';
import { buildHubs } from './sectorHubs.mjs';
import { shortName } from './seo';

const API_URL = (process.env.API_URL || 'http://localhost:4000/api').replace(/\/+$/, '');
export const REVALIDATE_SECONDS = 3600;
export const TAG_ALL = 'case-studies';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Public API base URL, handed to client components that call the API directly (views, corrections). */
export const publicApiUrl = () => API_URL;

async function get(path, { query, tags = [] } = {}) {
  const url = new URL(API_URL + path);
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    next: { revalidate: REVALIDATE_SECONDS, tags: [TAG_ALL, ...tags] },
  });
  if (!res.ok) {
    let message = `API ${res.status} for ${path}`;
    try {
      message = (await res.json())?.error?.message ?? message;
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(res.status, message);
  }
  return res.json();
}

const isBuild = () => process.env.NEXT_PHASE === 'phase-production-build';

/**
 * During `next build`, an unreachable API shouldn't fail the whole build: return the fallback and let
 * ISR fill the page in later. At runtime, errors are re-thrown so Next keeps serving the last good page.
 */
async function resilient(promise, fallback) {
  try {
    return await promise;
  } catch (err) {
    if (isBuild()) {
      console.warn(`[api] ${err.message}; using fallback during build`);
      return fallback;
    }
    throw err;
  }
}

export const FALLBACK_TAXONOMIES = {
  sectors: ['Fintech', 'eCommerce', 'Logistics', 'Mobility', 'Edtech', 'Healthtech', 'Foodtech', 'Agritech', 'SaaS', 'Media', 'Internet search', 'Online classifieds', 'Food Delivery', 'Travel', 'Proptech', 'Other'],
  failureCategories: [
    'No product-market fit',
    'Ran out of funding',
    'Unit economics / cash burn',
    'Regulatory / licensing',
    'Competition',
    'Team / co-founder conflict',
    'Governance / compliance issues',
    'Operations / logistics',
    'Market timing',
    'Macroeconomic (FX, inflation)',
    'Legal',
    'Other',
  ],
  cities: ['Dhaka', 'Chattogram', 'Sylhet', 'Khulna', 'Rajshahi', 'Other'],
  outcomes: ['Shut down', 'Acquired', 'Dormant', 'Pivoted', 'Defunct'],
};

const EMPTY_LIST = { items: [], total: 0, page: 1, limit: 12, totalPages: 1, hasNextPage: false, hasPrevPage: false };

export const getTaxonomies = () => resilient(get('/public/taxonomies'), FALLBACK_TAXONOMIES).catch(() => FALLBACK_TAXONOMIES);

export const getStats = () => resilient(get('/public/stats', { tags: ['stats'] }), null);

export const listCaseStudies = (params = {}) =>
  resilient(get('/public/case-studies', { query: { limit: 12, ...params } }), { ...EMPTY_LIST, unavailable: true });

/** Full published document (+ prevSlug/nextSlug), or null when it doesn't exist. */
export async function getCaseStudy(slug, lang) {
  try {
    // lang="bn" asks the API for the Bangla fields too (it returns them only where a translation exists).
    return await get(`/public/case-studies/${encodeURIComponent(slug)}`, {
      query: lang === 'bn' ? { lang: 'bn' } : undefined,
      tags: [`case-study:${slug}`],
    });
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) return null;
    if (isBuild()) return null;
    throw err;
  }
}

/** Every published list item matching `query`, newest first, paging through the API's 50-per-page maximum. */
async function listAll(query) {
  const out = [];
  let page = 1;
  for (;;) {
    const data = await get('/public/case-studies', { query: { ...query, page, limit: 50 } });
    out.push(...data.items);
    if (!data.hasNextPage) break;
    page += 1;
  }
  return out;
}

/** Every published slug (+ updatedAt). */
export async function getAllPublished() {
  const items = await listAll();
  return items.map((i) => ({ slug: i.slug, updatedAt: i.updatedAt, publishedAt: i.publishedAt, bnAvailable: Boolean(i.bnAvailable) }));
}

function toArchiveCase({ slug, name, name_bn, tagline, tagline_bn, translationStatus, logoUrl, readingTimeMinutes, atAGlance, failureReasons }) {
  const { sector, city, foundedYear, shutDownYear } = atAGlance ?? {};
  return {
    ...{ slug, name, name_bn, tagline, tagline_bn, translationStatus, logoUrl, readingTimeMinutes },
    atAGlance: { sector, city, foundedYear, shutDownYear },
    causes: (failureReasons ?? []).map((r) => ({ category: r.category, weight: causeWeight(r.summary) })),
  };
}

/**
 * Every published case study, cut down to what the archive's cards, filters and heatmap use (it is all sent to the
 * browser). null when the API can't be reached during a build.
 */
export async function getArchiveCases(lang) {
  const items = await resilient(listAll(lang === 'bn' ? { lang: 'bn' } : undefined), null);
  return items?.map(toArchiveCase);
}

/** The sectors with enough published cases for their own /sectors/<slug> page. Same cached request as the archive. */
export async function getSectorHubs() {
  const items = await resilient(listAll(), []);
  return buildHubs(items.map((i) => ({ ...toArchiveCase(i), status: i.status, updatedAt: i.updatedAt, fundingAmountUSD: i.atAGlance?.fundingAmountUSD })));
}

/** Editor-written "What the cases have in common" for a sector ({ text, sources }), or null when none is published. */
export async function getSectorText(sector) {
  try {
    const { pages } = await resilient(get('/public/sector-pages'), { pages: [] });
    return pages.find((p) => p.sector === sector) ?? null;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null; // an API from before this section existed
    throw err;
  }
}

/** { eCommerce: '/sectors/ecommerce', … } for linking sector names. Empty on error: a missing link must never break a page. */
export const getHubPaths = () =>
  getSectorHubs()
    .then((hubs) => Object.fromEntries(hubs.map((h) => [h.sector, h.path])))
    .catch(() => ({}));

/** Slugs the API's own text search finds (the first pass; see matchCases in search.mjs for what happens when it's empty). */
export async function searchSlugs(q, lang) {
  const items = await listAll({ q: capQuery(q), ...(lang === 'bn' ? { lang: 'bn' } : {}) });
  return items.map((i) => i.slug);
}

/**
 * Everything /risk-checker needs (see lib/riskChecker/types.d.ts): published cases only, checked on the way in.
 * Invalid entries are logged and left out, so one bad tag in the admin can't take the page down.
 * @returns {Promise<import('./riskChecker/types').RiskData>}
 */
export async function getRiskCheckerData() {
  const raw = await resilient(get('/public/risk-checker'), null);
  const { data, problems } = cleanRiskData(raw);
  if (raw && problems.length) console.error(`[risk-checker] left out invalid data:\n- ${problems.join('\n- ')}`);
  return { ...data, cases: data.cases.map((c) => ({ ...c, name: shortName(c.name) })) };
}

export const getAllPublishedSafe = () => resilient(getAllPublished(), []);
