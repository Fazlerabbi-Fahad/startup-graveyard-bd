'use client';

import Link from 'next/link';
import { SITE_NAME } from '@/lib/site';
import { localePath } from '@/lib/i18n';
import { BN_UI_REVIEWED } from '@/lib/i18n/dictionary';
import { useUi } from '@/lib/i18n/useUi';
import { Mark } from './Icons';

export function Footer() {
  const { lang, ui } = useUi();
  const year = new Date().getFullYear();
  return (
    <footer lang={lang} className="mt-24 bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:grid-cols-[1fr_auto] sm:px-8">
        <div className="max-w-md">
          <p className="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight">
            <Mark className="size-7" />
            <span lang="en">{SITE_NAME}</span>
          </p>
          <p className="mt-3 font-serif text-lg leading-relaxed text-muted">{ui.tagline}</p>
        </div>
        <nav aria-label={ui.footer.nav}>
          <ul className="grid gap-1 text-[0.95rem]">
            <li>
              <Link href={localePath(lang, '/case-studies')} className="inline-flex min-h-11 items-center hover:text-accent">
                {ui.footer.allCaseStudies}
              </Link>
            </li>
            <li>
              <Link href={localePath(lang, '/about')} className="inline-flex min-h-11 items-center hover:text-accent">
                {ui.footer.about}
              </Link>
            </li>
            {/* English only for now. */}
            <li>
              <Link href="/risk-checker" className="inline-flex min-h-11 items-center hover:text-accent">
                {ui.footer.riskChecker}
              </Link>
            </li>
            {/* The contact form exists in English only for now. */}
            <li>
              <Link href="/contact?topic=suggestion" className="inline-flex min-h-11 items-center hover:text-accent">
                {ui.footer.suggest}
              </Link>
            </li>
            <li>
              <Link href="/contact" className="inline-flex min-h-11 items-center hover:text-accent">
                {ui.footer.contact}
              </Link>
            </li>
            {/* English only for now, like the contact form. */}
            <li>
              <Link href="/privacy-policy" className="inline-flex min-h-11 items-center hover:text-accent">
                {ui.footer.privacy}
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto max-w-7xl space-y-2 px-5 pb-10 sm:px-8">
        <p className="label">
          © {year} <span lang="en">{SITE_NAME}</span> · {ui.footer.note}
        </p>
        {/* Shown on every Bangla page until a person approves the interface translation (see lib/i18n/dictionary.js). */}
        {lang === 'bn' && !BN_UI_REVIEWED && <p className="font-serif text-sm text-muted">{ui.uiUnreviewed}</p>}
      </div>
    </footer>
  );
}
