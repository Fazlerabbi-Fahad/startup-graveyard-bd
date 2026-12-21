'use client';

import Link from 'next/link';
import { getUi, localePath } from '@/lib/i18n';

export function ErrorView({ lang = 'en', reset }) {
  const t = getUi(lang).errorPage;
  return (
    <div className="mx-auto max-w-7xl px-5 pt-20 pb-10 sm:px-8 sm:pt-28">
      <p className="label">{t.eyebrow}</p>
      <h1 className="mt-6 max-w-[24ch] text-h1">{t.title}</h1>
      <p className="mt-6 max-w-[48ch] text-body text-muted">{t.body}</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-medium text-paper hover:bg-accent hover:text-on-accent"
        >
          {t.retry}
        </button>
        <Link href={localePath(lang, '/')} className="inline-flex min-h-12 items-center rounded-full bg-surface px-6 font-medium hover:bg-ink hover:text-paper">
          {t.home}
        </Link>
      </div>
    </div>
  );
}
