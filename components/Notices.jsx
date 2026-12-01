import Link from 'next/link';
import { getUi } from '@/lib/i18n';

/** Small tag shown where a Bangla page falls back to English text. */
export function EnglishOnly({ className = '' }) {
  return (
    <span
      lang="en"
      className={`ml-2 inline-flex items-center rounded-full bg-surface px-2 py-0.5 align-middle font-mono text-[0.65rem] tracking-[0.06em] text-muted uppercase ${className}`}
    >
      English only
    </span>
  );
}

/** Text that may be English-only: `value` is { text, englishOnly } from localizeCaseStudy(). */
export function Txt({ value }) {
  if (!value?.text) return null;
  if (!value.englishOnly) return value.text;
  return (
    <>
      <span lang="en">{value.text}</span>
      <EnglishOnly />
    </>
  );
}

/** Banner for a Bangla case study whose translation is an unreviewed machine draft. */
export function MachineDraftNotice({ englishHref }) {
  const ui = getUi('bn');
  return (
    <div role="note" className="rounded-2xl border border-rule bg-surface px-5 py-4" data-nosnippet="">
      <p className="font-display text-base font-bold">{ui.cs.machineDraftTitle}</p>
      <p className="mt-1 font-serif text-[1.05rem] leading-relaxed">{ui.cs.machineDraftBody}</p>
      {englishHref && (
        <Link href={englishHref} hrefLang="en" lang="en" className="link mt-2 inline-block font-display text-[0.95rem] font-semibold">
          {ui.cs.machineDraftLink} (English)
        </Link>
      )}
    </div>
  );
}

/** Banner for a Bangla case study page that has no translation at all yet. */
export function NotTranslatedNotice({ englishHref }) {
  const ui = getUi('bn');
  return (
    <div role="note" className="rounded-2xl border border-rule bg-surface px-5 py-4" data-nosnippet="">
      <p className="font-display text-base font-bold">{ui.cs.notTranslatedTitle}</p>
      <p className="mt-1 font-serif text-[1.05rem] leading-relaxed">{ui.cs.notTranslatedBody}</p>
      {englishHref && (
        <Link href={englishHref} hrefLang="en" lang="en" className="link mt-2 inline-block font-display text-[0.95rem] font-semibold">
          {ui.cs.viewEnglish}
        </Link>
      )}
    </div>
  );
}
