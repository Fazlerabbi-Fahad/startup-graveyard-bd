import Link from 'next/link';
import { getUi, localePath } from '@/lib/i18n';
import { SearchBox } from '@/components/SearchBox';

export function notFoundMetadata(lang) {
  return { title: getUi(lang).notFoundPage.metaTitle, robots: { index: false } };
}

export function NotFoundView({ lang = 'en' }) {
  const t = getUi(lang).notFoundPage;
  return (
    <div className="mx-auto max-w-7xl px-5 pt-20 pb-10 sm:px-8 sm:pt-28">
      <p className="label">{t.eyebrow}</p>
      <h1 className="mt-6 text-h1 max-w-[14ch] text-balance">{t.title}</h1>
      <p className="mt-6 max-w-[44ch] text-h3 font-normal">{t.body}</p>
      <div className="mt-12 max-w-xl">
        <SearchBox id="notfound-search" lang={lang} />
      </div>
      <ul className="mt-8 flex flex-wrap gap-3">
        <li>
          <Link href={localePath(lang, '/')} className="inline-flex min-h-12 items-center rounded-full bg-ink px-6 font-medium text-paper hover:bg-accent hover:text-on-accent">
            {t.home}
          </Link>
        </li>
        <li>
          <Link href={localePath(lang, '/case-studies')} className="inline-flex min-h-12 items-center rounded-full bg-surface px-6 font-medium text-ink hover:bg-ink hover:text-paper">
            {t.archive}
          </Link>
        </li>
      </ul>
    </div>
  );
}
