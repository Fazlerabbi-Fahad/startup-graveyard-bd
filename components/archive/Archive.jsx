'use client';

import { useEffect, useMemo, useRef, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { parseFilters, toQueryString } from '@/lib/filters';
import { filterCases } from '@/lib/heatmap.mjs';
import { label } from '@/lib/i18n';
import { useUi } from '@/lib/i18n/useUi';
import { ArchiveResults } from './ArchiveResults';
import { FilterBar } from './FilterBar';
import { Heatmap } from './Heatmap';

/**
 * The heatmap, the filters and the list. The URL is the only state, and filtering happens here in the browser;
 * only text search goes back to the server, which returns the slugs that match (`search`), or close ones if none do.
 */
export function Archive({ cases, grids, hubPaths, search, taxonomies, years, autoFocusSearch }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { ui } = useUi();
  const a = ui.archive;
  const statusRef = useRef(null);
  const [pending, startTransition] = useTransition();

  const filters = useMemo(() => parseFilters(Object.fromEntries(params), taxonomies), [params, taxonomies]);
  const key = toQueryString(filters);
  // After Back or Forward the page can hold the results of another search: fetch the right ones.
  const searchIsStale = Boolean(filters.q) && search?.q !== filters.q;
  useEffect(() => {
    if (searchIsStale) startTransition(() => router.refresh());
  }, [searchIsStale, router]);

  const found = filters.q && !searchIsStale ? search : null;
  const items = useMemo(() => filterCases(cases, filters, found?.slugs, { ranked: found?.close }), [cases, filters, found]);
  const closeOnly = Boolean(found?.close) && items.length > 0;

  function go(next, { push = false } = {}) {
    const url = `${pathname}${toQueryString(next)}`;
    if (next.q && next.q !== search?.q) startTransition(() => router.replace(url, { scroll: false }));
    else window.history[push ? 'pushState' : 'replaceState'](null, '', url);
  }

  const { sector, cause, weight, ...others } = filters;
  const cell = Boolean(sector && cause);

  /** A cell counts the whole archive, so picking one drops the other filters: the list then matches its number. */
  function pickCell(next) {
    go({ ...(next ?? {}), weight }, { push: true });
    if (next) requestAnimationFrame(() => statusRef.current?.scrollIntoView({ block: 'nearest' }));
  }

  const active = Boolean(filters.q || sector || cause || filters.city || filters.year);
  const button = 'inline-flex min-h-11 items-center rounded-full px-5 font-medium transition-colors';

  return (
    <>
      <Heatmap
        grids={grids}
        hubPaths={hubPaths}
        total={cases.length}
        filters={filters}
        onPick={pickCell}
        onPrimaryOnly={(on) => go({ ...filters, weight: on ? 'primary' : undefined })}
      />

      <FilterBar filters={filters} taxonomies={taxonomies} years={years} pending={pending} onApply={go} autoFocusSearch={autoFocusSearch} />

      <div ref={statusRef} className="mt-8 mb-6 flex min-h-11 scroll-mb-40 flex-wrap items-center gap-x-4 gap-y-2">
        <p className={cell ? 'text-h4' : 'label'} aria-live="polite" id="results-count">
          {cell
            ? ui.heatmap.showing(items.length, label(ui, 'sectors', sector), label(ui, 'categories', cause), weight === 'primary')
            : active
              ? a.found(items.length)
              : ui.caseStudyCount(items.length)}
        </p>
        {cell && (
          <button type="button" onClick={() => go({ ...others, weight }, { push: true })} className={`${button} bg-surface hover:bg-ink hover:text-paper`}>
            {ui.heatmap.clear}
          </button>
        )}
      </div>

      {/* Always in the page, so screen readers notice when the text appears. */}
      <p role="status" className={closeOnly ? 'mb-6 text-body wrap-anywhere' : undefined}>
        {closeOnly && a.closeMatches(found.q)}
      </p>

      {items.length === 0 ? (
        <div className="rounded-3xl bg-surface px-6 py-16 text-center sm:px-12">
          <p className="text-h3">{active ? a.emptyFiltered : a.emptyNone}</p>
          <p className="mx-auto mt-3 max-w-md text-body text-muted">{active ? a.emptyFilteredBody : a.emptyNoneBody}</p>
          {active && (
            <button type="button" onClick={() => go({})} className={`${button} mt-8 bg-ink text-paper hover:bg-accent hover:text-on-accent`}>
              {a.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <ArchiveResults key={key} items={items} />
      )}
    </>
  );
}
