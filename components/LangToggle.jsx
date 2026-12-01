'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { counterpartPath, getUi, isMirrored, langFromPath } from '@/lib/i18n';

function ToggleLink({ pathname, search }) {
  if (!isMirrored(pathname)) return null; // e.g. /contact has no Bangla twin
  const t = getUi(langFromPath(pathname)).langToggle;
  // Same page, other language; the filters and search stay in the URL.
  const href = `${counterpartPath(pathname)}${search ? `?${search}` : ''}`;
  return (
    <Link
      href={href}
      hrefLang={t.hreflang}
      lang={t.lang}
      aria-label={t.aria}
      title={t.aria}
      className="tap inline-flex items-center rounded-full px-3 font-display text-[0.92rem] font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
    >
      {t.label}
    </Link>
  );
}

function WithSearch() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return <ToggleLink pathname={pathname} search={search} />;
}

/** Header link to the same page in the other language. */
export function LangToggle() {
  const pathname = usePathname();
  // useSearchParams needs a Suspense boundary; until it resolves the link works without the query string.
  return (
    <Suspense fallback={<ToggleLink pathname={pathname} search="" />}>
      <WithSearch />
    </Suspense>
  );
}
