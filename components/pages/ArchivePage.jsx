import { getArchiveCases, getHubPaths, getTaxonomies, searchSlugs } from '@/lib/api';
import { describeFilters, parseFilters, yearOptions } from '@/lib/filters';
import { buildGrid } from '@/lib/heatmap.mjs';
import { getUi, label, localePath } from '@/lib/i18n';
import { matchCases } from '@/lib/search.mjs';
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
  const [cases, exact, hubPaths] = await Promise.all([
    getArchiveCases(lang),
    q ? searchSlugs(q, lang) : null,
    lang === 'en' ? getHubPaths() : {}, // sector pages are English only for now
  ]);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
      <header className="max-w-3xl">
        <p className="label">{a.eyebrow}</p>
        <h1 className="mt-4 text-h1">{a.title}</h1>
        <p className="mt-4 text-body text-muted">{a.intro}</p>
      </header>

      {cases ? (
        <Archive
          cases={cases}
          grids={{ all: buildGrid(cases), primary: buildGrid(cases, { primaryOnly: true }) }}
          search={q ? { q, ...matchCases(cases, q, exact, (group, value) => label(ui, group, value)) } : null}
          hubPaths={hubPaths}
          taxonomies={tax}
          years={yearOptions()}
          autoFocusSearch={raw?.focus === 'search'}
        />
      ) : (
        <div className="mt-12 rounded-3xl bg-surface px-6 py-16 text-center sm:px-12">
          <p className="text-h3">{a.emptyUnavailable}</p>
          <p className="mx-auto mt-3 max-w-md text-body text-muted">{a.emptyUnavailableBody}</p>
        </div>
      )}
    </div>
  );
}
