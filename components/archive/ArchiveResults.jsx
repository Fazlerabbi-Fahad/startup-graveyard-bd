'use client';

import { useState } from 'react';
import { useUi } from '@/lib/i18n/useUi';
import { CaseStudyCard } from '../CaseStudyCard';

const PAGE = 12;

export function ArchiveResults({ items }) {
  const { lang, ui } = useUi();
  const [limit, setLimit] = useState(PAGE);
  const shown = items.slice(0, limit);

  return (
    <>
      <ul className="grid gap-5 wrap-anywhere sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((cs) => (
          <li key={cs.slug}>
            {/* No scroll reveals: filtering moves cards around, and a card waiting for its reveal would stay hidden. */}
            <CaseStudyCard cs={cs} headingLevel="h2" reveal={false} lang={lang} />
          </li>
        ))}
      </ul>
      {items.length > limit && (
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={() => setLimit(limit + PAGE)}
            aria-describedby="results-count"
            className="inline-flex min-h-12 items-center rounded-full bg-surface px-8 font-display font-semibold transition-colors hover:bg-ink hover:text-paper"
          >
            {ui.results.loadMore}
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {ui.results.srShown(shown.length)}
      </p>
    </>
  );
}
