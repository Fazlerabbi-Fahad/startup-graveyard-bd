import Link from 'next/link';
import { getTaxonomies, listCaseStudies } from '@/lib/api';
import { describeFilters, parseFilters, yearOptions } from '@/lib/filters';
import { getUi, localePath } from '@/lib/i18n';
import { FilterBar } from '@/components/archive/FilterBar';
import { ArchiveResults } from '@/components/archive/ArchiveResults';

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
  const filters = parseFilters(raw, tax);
  // The API returns published case studies only, whichever language is asked for.
  const data = await listCaseStudies({ ...filters, page: 1, limit: 12, ...(lang === 'bn' ? { lang: 'bn' } : {}) });
  const active = Object.keys(filters).length > 0;
  const key = JSON.stringify(filters);

  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
      <header className="max-w-3xl">
        <p className="label">{a.eyebrow}</p>
        <h1 className="mt-4 font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.98] font-extrabold tracking-tight">{a.title}</h1>
        <p className="mt-4 font-serif text-xl leading-relaxed text-muted">{a.intro}</p>
      </header>

      <FilterBar filters={filters} taxonomies={tax} years={yearOptions()} autoFocusSearch={raw?.focus === 'search'} />

      <p className="label mt-8 mb-6" aria-live="polite" id="results-count">
        {data.unavailable ? a.unavailableCount : active ? a.found(data.total) : ui.caseStudyCount(data.total)}
      </p>

      {data.items.length === 0 ? (
        <div className="rounded-3xl bg-surface px-6 py-16 text-center sm:px-12">
          <p className="font-display text-2xl font-extrabold tracking-tight">{data.unavailable ? a.emptyUnavailable : active ? a.emptyFiltered : a.emptyNone}</p>
          <p className="mx-auto mt-3 max-w-md font-serif text-lg text-muted">
            {data.unavailable ? a.emptyUnavailableBody : active ? a.emptyFilteredBody : a.emptyNoneBody}
          </p>
          {active && (
            <Link
              href={localePath(lang, '/case-studies')}
              className="mt-8 inline-flex min-h-11 items-center rounded-full bg-ink px-6 font-display font-semibold text-paper hover:bg-accent hover:text-on-accent"
            >
              {a.resetFilters}
            </Link>
          )}
        </div>
      ) : (
        <ArchiveResults key={`results:${key}`} initial={data} filters={filters} />
      )}
    </div>
  );
}
