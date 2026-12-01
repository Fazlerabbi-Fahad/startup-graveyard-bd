import Link from 'next/link';
import { getUi, localePath } from '@/lib/i18n';
import { CONTACT_EMAIL, SITE_NAME } from '@/lib/site';
import { Undertakers } from '@/components/Undertakers';

export function aboutMetadata(lang) {
  const ui = getUi(lang).about;
  return {
    title: ui.metaTitle,
    description: ui.metaDescription(SITE_NAME),
    alternates: { canonical: localePath(lang, '/about'), languages: { en: '/about', bn: localePath('bn', '/about'), 'x-default': '/about' } },
  };
}

const h2 = 'font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight font-extrabold tracking-tight';

export function AboutView({ lang = 'en' }) {
  const ui = getUi(lang);
  const a = ui.about;
  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 sm:px-8 sm:pt-20">
      <header className="max-w-4xl">
        <p className="label">{a.eyebrow}</p>
        <h1 className="h-display mt-6 text-balance">{a.title}</h1>
      </header>

      <div className="mt-16 grid gap-16 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="hidden lg:block" />
        <div className="max-w-[68ch] space-y-20">
          <section aria-labelledby="why">
            <h2 id="why" className={h2} data-reveal="">
              {a.whyTitle}
            </h2>
            <div className="prose mt-6">
              <p className="prose-lead !text-[1.3rem]">{a.whyLead}</p>
              <p>{a.why2(SITE_NAME)}</p>
              <p>{a.why3}</p>
            </div>
          </section>

          <section aria-labelledby="how">
            <h2 id="how" className={h2} data-reveal="">
              {a.howTitle}
            </h2>
            <div className="prose mt-6">
              <p>{a.how1}</p>
              <p>{a.how2}</p>
              <p>{a.how3}</p>
            </div>
          </section>

          <section aria-labelledby="standards">
            <h2 id="standards" className={h2} data-reveal="">
              {a.standardsTitle}
            </h2>
            <ol className="mt-8 space-y-6">
              {a.standards.map(([title, body], i) => (
                <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-3" data-reveal="">
                  <span className="font-mono text-lg font-medium text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="font-display text-xl font-bold tracking-tight">{title}</h3>
                    <p className="mt-1.5 font-serif text-[1.1rem] leading-relaxed text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="contribute-title" id="contribute" className="scroll-mt-28">
            <h2 id="contribute-title" className={h2} data-reveal="">
              {a.contributeTitle}
            </h2>
            <div className="prose mt-6">
              <p>
                <strong>{a.corrections}</strong> {a.correctionsBody}
              </p>
              <p>
                <strong>{a.suggestions}</strong> {a.suggestionsBody}
                {CONTACT_EMAIL ? (
                  <>
                    {a.suggestionsEmailA}
                    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                    {a.suggestionsEmailB}
                  </>
                ) : (
                  a.suggestionsFallback
                )}
              </p>
            </div>
            <Link
              href={localePath(lang, '/case-studies')}
              className="mt-8 inline-flex min-h-12 items-center rounded-full bg-ink px-7 font-display font-semibold text-paper transition-colors hover:bg-accent hover:text-on-accent"
            >
              {a.browse}
            </Link>
            <p className="mt-6">
              {/* The contact form exists in English only for now. */}
              <Link href="/contact?topic=suggestion" className="link">
                {a.contactLink}
              </Link>
            </p>
          </section>

          <Undertakers compact lang={lang} />
        </div>
      </div>
    </div>
  );
}
