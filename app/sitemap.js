import { getAllPublishedSafe, getSectorHubs } from '@/lib/api';
import { localePath } from '@/lib/i18n';
import { absoluteUrl } from '@/lib/site';

export const revalidate = 3600;

/** One page in both languages, each pointing at the other as its alternate. */
const pair = (path, extra) => [
  { url: absoluteUrl(path), ...extra, alternates: { languages: { en: absoluteUrl(path), bn: absoluteUrl(localePath('bn', path)) } } },
  { url: absoluteUrl(localePath('bn', path)), ...extra, alternates: { languages: { en: absoluteUrl(path), bn: absoluteUrl(localePath('bn', path)) } } },
];

export default async function sitemap() {
  const [all, hubs] = await Promise.all([getAllPublishedSafe(), getSectorHubs()]);
  const newest = all.reduce((max, cs) => (cs.updatedAt && cs.updatedAt > max ? cs.updatedAt : max), '');
  const lastModified = newest ? new Date(newest) : new Date();

  return [
    ...pair('/', { lastModified, changeFrequency: 'weekly', priority: 1 }),
    ...pair('/case-studies', { lastModified, changeFrequency: 'weekly', priority: 0.9 }),
    ...pair('/about', { changeFrequency: 'yearly', priority: 0.4 }),
    { url: absoluteUrl('/contact'), changeFrequency: 'yearly', priority: 0.3 },
    { url: absoluteUrl('/risk-checker'), changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/privacy-policy'), changeFrequency: 'yearly', priority: 0.2 },
    // English only, and only sectors with enough published cases to have a page.
    ...hubs.map((h) => ({ url: absoluteUrl(h.path), lastModified: h.updatedAt ? new Date(h.updatedAt) : undefined, changeFrequency: 'weekly', priority: 0.7 })),
    // Published case studies only (the API never lists drafts). The Bangla page is listed only where a Bangla
    // version exists: an untranslated /bn page is marked noindex, so it does not belong in a sitemap.
    ...all.flatMap((cs) => {
      const path = `/case-studies/${cs.slug}`;
      const meta = { lastModified: cs.updatedAt ? new Date(cs.updatedAt) : undefined, changeFrequency: 'monthly', priority: 0.8 };
      return cs.bnAvailable ? pair(path, meta) : [{ url: absoluteUrl(path), ...meta }];
    }),
  ];
}
