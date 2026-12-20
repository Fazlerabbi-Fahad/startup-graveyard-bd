import Link from 'next/link';
import { yearsSpan } from '@/lib/format';
import { cardText, getUi, label, localePath } from '@/lib/i18n';
import { Logo } from './RemoteImage';
import { ReasonTag } from './ReasonIcon';

/** Archive / home card. Works in server and client trees (no hooks). */
export function CaseStudyCard({ cs, headingLevel = 'h3', reveal = true, lang = 'en' }) {
  const H = headingLevel;
  const ui = getUi(lang);
  const g = cs.atAGlance ?? {};
  const text = cardText(cs, lang);
  const meta = [g.sector ? label(ui, 'sectors', g.sector) : null, yearsSpan(g, lang === 'bn' ? ui : undefined)].filter(Boolean).join(' · ');
  // The archive sends `causes` (category and weight, no long text); other lists pass the API document.
  const reasons = [...new Set((cs.causes ?? cs.failureReasons ?? []).map((r) => r.category))].slice(0, 2);

  return (
    <article
      data-reveal={reveal ? '' : undefined}
      className="group relative flex h-full flex-col rounded-2xl bg-surface p-6 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgb(0_0_0/0.35)] focus-within:-translate-y-1 motion-reduce:hover:translate-y-0 motion-reduce:focus-within:translate-y-0"
    >
      <div className="flex items-center gap-3">
        <Logo src={cs.logoUrl} name={text.name} size={44} />
        {meta && <p className="label">{meta}</p>}
      </div>
      <H className="mt-5 font-display text-[1.6rem] leading-tight font-extrabold tracking-tight text-balance">
        <Link href={localePath(lang, `/case-studies/${cs.slug}`)} className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-accent">
          {text.name}
        </Link>
      </H>
      {text.tagline && <p className="mt-2 font-serif text-[1.075rem] leading-relaxed text-muted">{text.tagline}</p>}
      <div className="mt-auto pt-6">
        {text.machineDraft && <p className="mb-3 font-mono text-[0.7rem] tracking-[0.04em] text-muted">{ui.card.machineDraft}</p>}
        {reasons.length > 0 && (
          <ul className="mb-4 flex flex-wrap gap-1.5" aria-label={ui.card.mainReasons}>
            {reasons.map((r) => (
              <li key={r}>
                <ReasonTag category={r} lang={lang} />
              </li>
            ))}
          </ul>
        )}
        {cs.readingTimeMinutes > 0 && <p className="label">{ui.minRead(cs.readingTimeMinutes)}</p>}
      </div>
    </article>
  );
}
