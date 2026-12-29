import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getCaseStudy, getHubPaths, listCaseStudies, publicApiUrl } from '@/lib/api';
import { excerpt, formatDate, isoDate } from '@/lib/format';
import { getUi, hasBangla, label, localePath, localizeCaseStudy } from '@/lib/i18n';
import { SITE_NAME_FULL, absoluteUrl } from '@/lib/site';
import { publicNotes } from '@/lib/publicNotes.mjs';
import { buildFaq, caseStudyTitle, pickRelated, quickAnswer, shortName } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { RemoteImage, Logo } from '@/components/RemoteImage';
import { EnglishOnly, MachineDraftNotice, NotTranslatedNotice, Txt } from '@/components/Notices';
import { Markdown } from '@/components/reading/Markdown';
import { ProgressBar } from '@/components/reading/ProgressBar';
import { TocDesktop, TocMobile } from '@/components/reading/Toc';
import { AtAGlance, Competitors, Lessons, ReasonCards, ReasonTags, Section, Sources, Timeline } from '@/components/reading/Blocks';
import { CorrectionForm } from '@/components/reading/CorrectionForm';
import { ShareButtons } from '@/components/reading/ShareButtons';
import { PrevNext } from '@/components/reading/PrevNext';
import { Related } from '@/components/reading/Related';
import { ViewPing } from '@/components/reading/ViewPing';
import { Undertakers } from '@/components/Undertakers';

/** Does a Bangla version exist? Bangla responses say so through translationStatus, English ones through bnAvailable. */
const bnExists = (cs, lang) => (lang === 'bn' ? hasBangla(cs) : Boolean(cs.bnAvailable));

export async function caseStudyMetadata(lang, slug) {
  const ui = getUi(lang);
  const cs = await getCaseStudy(slug, lang);
  if (!cs) return { title: ui.cs.notFound, robots: { index: false } };

  const L = localizeCaseStudy(cs, lang);
  const name = shortName(L.name.text);
  const fallback =
    lang === 'bn' ? `${name} কেন ব্যর্থ হয়েছিল, আর উদ্যোক্তারা তা থেকে কী শিখতে পারেন।` : `How ${name} failed, and what founders can learn from it.`;
  const description = L.tagline.text || excerpt(L.section('executiveSummary').text) || fallback;
  const title = caseStudyTitle(cs, lang);
  const path = localePath(lang, `/case-studies/${cs.slug}`);
  const englishPath = `/case-studies/${cs.slug}`;
  const translated = bnExists(cs, lang);

  // A Bangla page with no Bangla text is just the English page again: keep it out of search and point at the original.
  const untranslatedBn = lang === 'bn' && !translated;

  return {
    title,
    description,
    alternates: {
      canonical: untranslatedBn ? englishPath : path,
      ...(translated ? { languages: { en: englishPath, bn: localePath('bn', englishPath), 'x-default': englishPath } } : {}),
    },
    ...(untranslatedBn ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'article',
      siteName: SITE_NAME_FULL,
      title,
      description,
      url: path,
      locale: lang === 'bn' ? 'bn_BD' : 'en_US',
      images: [absoluteUrl(`${englishPath}/opengraph-image`)],
      publishedTime: isoDate(cs.publishedAt),
      modifiedTime: isoDate(cs.updatedAt),
      section: cs.atAGlance?.sector ?? undefined,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** Build the ordered list of sections that actually have content (shared by the body and the TOC). */
function buildSections(cs, ui, hasFaq) {
  const s = cs.sections ?? {};
  const has = (v) => typeof v === 'string' && v.trim() !== '';
  const t = ui.cs.sections;
  const list = [
    has(s.executiveSummary) && { id: 'executive-summary', label: t.executiveSummary },
    has(s.companyBackground) && { id: 'company-background', label: t.companyBackground },
    has(s.marketContext) && { id: 'market-context', label: t.marketContext },
    cs.timeline?.length && { id: 'timeline', label: t.timeline },
    (cs.failureReasons?.length || has(s.whatWentWrong)) && { id: 'what-went-wrong', label: t.whatWentWrong },
    has(s.whatCouldHaveBeenDone) && { id: 'what-could-have-been-done', label: t.whatCouldHaveBeenDone },
    cs.lessons?.length && { id: 'lessons', label: t.lessons },
    has(s.conclusion) && { id: 'conclusion', label: t.conclusion },
    hasFaq && { id: 'faq', label: t.faq },
    (publicNotes(s.researchNotes ?? '') || cs.sources?.length) && { id: 'sources', label: t.sources },
    cs.competitors?.length && { id: 'competitors', label: t.competitors },
  ];
  return list.filter(Boolean);
}

/** A Markdown section in the page language; English fallback gets lang="en" and a small "English only" note. */
function MarkdownBlock({ value, className }) {
  if (!value?.text) return null;
  if (!value.englishOnly) return <Markdown className={className}>{value.text}</Markdown>;
  return (
    <div lang="en">
      <p className="mb-3">
        <EnglishOnly className="!ml-0" />
      </p>
      <Markdown className={className}>{value.text}</Markdown>
    </div>
  );
}

export async function CaseStudyView({ lang = 'en', slug }) {
  const ui = getUi(lang);
  const cs = await getCaseStudy(slug, lang);
  if (!cs) notFound();

  const langParam = lang === 'bn' ? { lang: 'bn' } : {};
  const [prev, next] = await Promise.all([
    cs.prevSlug ? getCaseStudy(cs.prevSlug, lang) : null,
    cs.nextSlug ? getCaseStudy(cs.nextSlug, lang) : null,
  ]);

  // Internal links: same sector first, then shared causes and era. Failures here must never break the page.
  const [sameSector, latest, hubPaths] = await Promise.all([
    cs.atAGlance?.sector ? listCaseStudies({ sector: cs.atAGlance.sector, limit: 12, ...langParam }).catch(() => null) : null,
    listCaseStudies({ limit: 12, ...langParam }).catch(() => null),
    lang === 'en' ? getHubPaths() : {}, // sector pages are English only for now
  ]);
  const pool = [...new Map([...(sameSector?.items ?? []), ...(latest?.items ?? [])].map((c) => [c.slug, c])).values()];
  const related = pickRelated(cs, pool);

  const L = localizeCaseStudy(cs, lang);
  const g = cs.atAGlance ?? {};
  const name = shortName(L.name.text);
  const faq = buildFaq(cs, lang);
  const answer = quickAnswer(cs, lang);
  const sections = buildSections(cs, ui, faq.length > 0);
  const n = (id) => sections.findIndex((x) => x.id === id) + 1;
  const path = localePath(lang, `/case-studies/${cs.slug}`);
  const url = absoluteUrl(path);
  const englishHref = `/case-studies/${cs.slug}`;
  const lastVerified = formatDate(cs.lastVerifiedAt, ui.dateLocale);
  const title = caseStudyTitle(cs, lang);
  const sector = g.sector ? label(ui, 'sectors', g.sector) : null;
  const sectorHref = hubPaths[g.sector];
  const city = g.city ? label(ui, 'cities', g.city) : null;
  const lessons = L.lessons.filter((l) => l.text);
  const rawNotes = L.section('researchNotes');
  const notes = { ...rawNotes, text: publicNotes(rawNotes.text) };

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: title,
          description: L.tagline.text || excerpt(L.section('executiveSummary').text),
          inLanguage: lang,
          datePublished: isoDate(cs.publishedAt),
          dateModified: isoDate(cs.updatedAt),
          author: { '@type': 'Organization', name: SITE_NAME_FULL, url: absoluteUrl('/') },
          publisher: { '@type': 'Organization', name: SITE_NAME_FULL, url: absoluteUrl('/') },
          mainEntityOfPage: { '@type': 'WebPage', '@id': url },
          image: [absoluteUrl(`${englishHref}/opengraph-image`)],
          about: { '@type': 'Organization', name: cs.name },
          articleSection: g.sector ?? undefined,
          citation: (cs.sources ?? []).filter((src) => src.url).map((src) => ({ '@type': 'CreativeWork', name: src.title, url: src.url })),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: lang === 'bn' ? 'হোম' : 'Home', item: absoluteUrl(localePath(lang, '/')) },
            { '@type': 'ListItem', position: 2, name: ui.cs.caseStudies, item: absoluteUrl(localePath(lang, '/case-studies')) },
            { '@type': 'ListItem', position: 3, name, item: url },
          ],
        }}
      />
      {faq.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
          }}
        />
      )}
      <ProgressBar targetId="article" />
      <ViewPing apiUrl={publicApiUrl()} slug={cs.slug} />

      <article id="article">
        {/* Header */}
        <header className="mx-auto max-w-7xl px-5 pt-14 pb-12 sm:px-8 sm:pt-20">
          <nav aria-label={ui.cs.breadcrumb} className="label mb-6">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <li>
                <Link href={localePath(lang, '/case-studies')} className="hover:text-accent">
                  {ui.cs.caseStudies}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{name}</li>
            </ol>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <Logo src={cs.logoUrl} name={L.name.text} size={48} tone="bg-surface" />
            <p className="meta">
              {sectorHref ? (
                <Link href={sectorHref} className="link">
                  {sector}
                </Link>
              ) : (
                sector
              )}
              {sector && city && ' · '}
              {city}
              {!sector && !city && ui.cs.caseStudy}
            </p>
          </div>
          <h1 className="mt-8 text-h1 max-w-[24ch] text-balance break-words">{L.name.text}</h1>
          {L.tagline.text && (
            <p className="mt-6 max-w-[44ch] text-h3 font-normal text-balance">
              <Txt value={L.tagline} />
            </p>
          )}
          <ul className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3" aria-label={ui.cs.about}>
            {g.outcome && (
              <li>
                <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-tiny uppercase">
                  <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                  {label(ui, 'outcomes', g.outcome)}
                </span>
              </li>
            )}
            {cs.readingTimeMinutes > 0 && <li className="meta">{ui.minRead(cs.readingTimeMinutes)}</li>}
            <li className="meta">
              {lastVerified ? ui.cs.lastVerified(lastVerified) : ui.cs.updated(formatDate(cs.updatedAt, ui.dateLocale))}
            </li>
          </ul>
          {/* Bangla pages say plainly what kind of Bangla this is. */}
          {lang === 'bn' && (
            <div className="mt-8 max-w-[68ch]">
              {L.translationStatus === 'machine-draft' && <MachineDraftNotice englishHref={englishHref} />}
              {L.translationStatus === 'none' && <NotTranslatedNotice englishHref={englishHref} />}
            </div>
          )}
        </header>

        {cs.coverImageUrl && (
          <figure className="mx-auto mb-14 max-w-7xl px-5 sm:px-8">
            <RemoteImage
              src={cs.coverImageUrl}
              alt=""
              width={1600}
              height={900}
              priority
              sizes="(min-width: 1280px) 1216px, 100vw"
              className="aspect-[16/9] w-full rounded-3xl bg-surface object-cover"
            />
          </figure>
        )}

        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[15rem_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <TocDesktop sections={sections} />
          </aside>

          <div className="min-w-0">
            <TocMobile sections={sections} />

            <div className="max-w-[68ch] space-y-8">
              {answer && <p className="text-body text-pretty">{answer}</p>}
              <AtAGlance g={g} sectorHref={sectorHref} lang={lang} />
              <ReasonTags reasons={cs.failureReasons} lang={lang} />
            </div>

            <div className="mt-20 max-w-[68ch] space-y-20">
              {n('executive-summary') > 0 && (
                <Section id="executive-summary" index={n('executive-summary')} title={ui.cs.sections.executiveSummary} lang={lang}>
                  <MarkdownBlock value={L.section('executiveSummary')} className="prose prose-lead" />
                </Section>
              )}
              {n('company-background') > 0 && (
                <Section id="company-background" index={n('company-background')} title={ui.cs.sections.companyBackground} lang={lang}>
                  <MarkdownBlock value={L.section('companyBackground')} />
                </Section>
              )}
              {n('market-context') > 0 && (
                <Section id="market-context" index={n('market-context')} title={ui.cs.sections.marketContext} lang={lang}>
                  <MarkdownBlock value={L.section('marketContext')} />
                </Section>
              )}
              {n('timeline') > 0 && (
                <Section id="timeline" index={n('timeline')} title={ui.cs.sections.timeline} lang={lang}>
                  <Timeline items={L.timeline} lang={lang} />
                </Section>
              )}
              {n('what-went-wrong') > 0 && (
                <Section id="what-went-wrong" index={n('what-went-wrong')} title={ui.cs.sections.whyDidFail(name)} lang={lang}>
                  {L.failureReasons.length > 0 && <ReasonCards reasons={L.failureReasons} lang={lang} />}
                  <MarkdownBlock value={L.section('whatWentWrong')} />
                </Section>
              )}
              {n('what-could-have-been-done') > 0 && (
                <Section id="what-could-have-been-done" index={n('what-could-have-been-done')} title={ui.cs.sections.whatCouldHaveBeenDone} lang={lang}>
                  <MarkdownBlock value={L.section('whatCouldHaveBeenDone')} />
                </Section>
              )}
              {n('lessons') > 0 && (
                <Section id="lessons" index={n('lessons')} title={ui.cs.sections.lessons} lang={lang}>
                  <Lessons lessons={lessons} lang={lang} />
                </Section>
              )}
              {n('conclusion') > 0 && (
                <Section id="conclusion" index={n('conclusion')} title={ui.cs.sections.conclusion} lang={lang}>
                  <MarkdownBlock value={L.section('conclusion')} />
                </Section>
              )}
              {n('faq') > 0 && (
                <Section id="faq" index={n('faq')} title={ui.cs.sections.faqTitle} lang={lang}>
                  <dl className="space-y-6">
                    {faq.map((f) => (
                      <div key={f.q}>
                        <dt className="text-h4">{f.q}</dt>
                        <dd className="mt-2 text-body break-words">{f.a}</dd>
                      </div>
                    ))}
                  </dl>
                </Section>
              )}
              {n('sources') > 0 && (
                <Section id="sources" index={n('sources')} title={ui.cs.sections.sources} lang={lang}>
                  <MarkdownBlock value={notes} />
                  {cs.sources?.length > 0 && <Sources sources={cs.sources} lastVerifiedAt={lastVerified} lang={lang} />}
                </Section>
              )}
              {n('competitors') > 0 && (
                <Section id="competitors" index={n('competitors')} title={ui.cs.sections.competitors} lang={lang}>
                  <Competitors competitors={cs.competitors} lang={lang} />
                </Section>
              )}
            </div>

            {/* End of article */}
            <div className="mt-24 max-w-[68ch] space-y-16">
              {/* The risk checker is English only for now. */}
              <p className="rounded-3xl bg-surface p-6 text-body sm:p-8">
                {ui.cs.riskCta}{' '}
                <Link href="/risk-checker" hrefLang="en" className="link font-medium">
                  {ui.cs.riskCtaLink}
                </Link>
              </p>
              <ShareButtons url={url} title={lang === 'bn' ? title : `${cs.name}: why it failed`} />
              <CorrectionForm apiUrl={publicApiUrl()} slug={cs.slug} name={L.name.text} />
              <Undertakers compact lang={lang} />
            </div>
          </div>
        </div>
      </article>

      <Related items={related} lang={lang} />
      <PrevNext prev={prev} next={next} lang={lang} />
    </>
  );
}
