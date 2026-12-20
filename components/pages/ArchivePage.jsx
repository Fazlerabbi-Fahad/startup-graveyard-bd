import { getArchiveCases, getTaxonomies, searchSlugs } from '@/lib/api';
import { describeFilters, parseFilters, yearOptions } from '@/lib/filters';
import { buildGrid } from '@/lib/heatmap.mjs';
import { getUi, localePath } from '@/lib/i18n';
import { Archive } from '@/components/archive/Archive';

export async function archiveMetadata(lang, searchParams) {
  const ui = getUi(lang);
  const tax = await getTaxonomies();
  const f = parseFilters(await searchParams, tax);
  const desc = describeFilters(f, lang === 'bn' ? ui : undefined);
  const title = f.q ? ui.archive.metaSearch(f.q) : desc ? ui.archive.metaFiltered(desc) : ui.archive.metaAll;
  return {
    title,
    description: ui.archive.metaDescription,
    alternates: { canonical: localePath(lang, '/case-studies'), languages: { en: '/case-studies', bn: localePath('bn', '/case-studies'), 'x-default': '/case-studies' } },
    // Free-text search results shouldn't be indexed; filtered and plain archive pages can be.
    robots: f.q ? { index: false, follow: true } : undefined,
  };
}

export async function ArchivePage({ lang = 'en', searchParams }) {
  const ui = getUi(lang);
  const a = ui.archive;
  const raw = await searchParams;
  const tax = await getTaxonomies();
  const { q } = parseFilters(raw, tax);
  // The API returns published case studies only, whichever language is asked for. Cached like every other API call.
  const [cases, slugs] = await Promise.all([getArchiveCases(lang), q ? searchSlugs(q, lang) : null]);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
      <header className="max-w-3xl">
        <p className="label">{a.eyebrow}</p>
        <h1 className="mt-4 font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.98] font-extrabold tracking-tight">{a.title}</h1>
        <p className="mt-4 font-serif text-xl leading-relaxed text-muted">{a.intro}</p>
      </header>

      {cases ? (
        <Archive
          cases={cases}
          grids={{ all: buildGrid(cases), primary: buildGrid(cases, { primaryOnly: true }) }}
          search={q ? { q, slugs } : null}
          taxonomies={tax}
          years={yearOptions()}
          autoFocusSearch={raw?.focus === 'search'}
        />
      ) : (
        <div className="mt-12 rounded-3xl bg-surface px-6 py-16 text-center sm:px-12">
          <p className="font-display text-2xl font-extrabold tracking-tight">{a.emptyUnavailable}</p>
          <p className="mx-auto mt-3 max-w-md font-serif text-lg text-muted">{a.emptyUnavailableBody}</p>
        </div>
      )}
    </div>
  );
}
