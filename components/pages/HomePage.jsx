import Link from 'next/link';
import { getStats, getTaxonomies, listCaseStudies } from '@/lib/api';
import { reasonHref, sectorHref } from '@/lib/format';
import { getUi, label, localePath } from '@/lib/i18n';
import { SITE_NAME, SITE_NAME_FULL, absoluteUrl } from '@/lib/site';
import { CaseStudyCard } from '@/components/CaseStudyCard';
import { CountUp } from '@/components/CountUp';
import { SearchBox } from '@/components/SearchBox';
import { ReasonIcon } from '@/components/ReasonIcon';
import { Icon } from '@/components/Icons';
import { JsonLd } from '@/components/JsonLd';
import { Undertakers } from '@/components/Undertakers';

export function homeMetadata(lang) {
  const ui = getUi(lang);
  const path = localePath(lang, '/');
  const title = lang === 'bn' ? `${SITE_NAME_FULL}: ব্যর্থ বাংলাদেশি স্টার্টআপের কেস স্টাডি` : `${SITE_NAME_FULL}: failed startups as case studies`;
  return {
    title: { absolute: title },
    description: ui.description,
    alternates: { canonical: path, languages: { en: '/', bn: localePath('bn', '/'), 'x-default': '/' } },
    openGraph: { type: 'website', siteName: SITE_NAME_FULL, title: SITE_NAME_FULL, description: ui.description, url: path, locale: lang === 'bn' ? 'bn_BD' : 'en_US' },
    twitter: { title: SITE_NAME_FULL, description: ui.description },
  };
}

export async function HomePage({ lang = 'en' }) {
  const ui = getUi(lang);
  const h = ui.home;
  const langParam = lang === 'bn' ? { lang: 'bn' } : {};
  const [stats, latest, tax] = await Promise.all([getStats(), listCaseStudies({ limit: 6, ...langParam }), getTaxonomies()]);
  const reasons = (stats?.byFailureCategory ?? []).filter((r) => r.count > 0).sort((a, b) => b.count - a.count);
  const maxReason = Math.max(1, ...reasons.map((r) => r.count));
  const sectorCounts = new Map((stats?.bySector ?? []).map((s) => [s.sector, s.count]));
  const home = absoluteUrl(localePath(lang, '/'));

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: SITE_NAME_FULL,
          alternateName: ['Startup Graveyard BD', SITE_NAME],
          url: home,
          logo: absoluteUrl('/icon.png'),
          description: ui.description,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE_NAME_FULL,
          alternateName: ['Startup Graveyard BD', SITE_NAME],
          description: ui.description,
          url: home,
          inLanguage: lang,
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl(localePath(lang, '/case-studies'))}?q={search_term_string}` },
            'query-input': 'required name=search_term_string',
          },
        }}
      />

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-5 pt-16 pb-20 sm:px-8 sm:pt-24 sm:pb-28">
        <p className="label">{h.eyebrow}</p>
        <h1 className="h-display mt-6 max-w-[14ch] text-balance" lang="en">
          {SITE_NAME}
        </h1>
        <p className="h-light mt-6 max-w-[22ch] text-[clamp(1.75rem,4vw,3rem)] leading-[1.1] text-balance">{ui.tagline}</p>
        <p className="mt-8 max-w-[56ch] font-serif text-lg leading-relaxed text-muted">{ui.description}</p>
        <div className="mt-10 flex max-w-2xl flex-col gap-5">
          <SearchBox id="hero-search" lang={lang} />
          <Link href={localePath(lang, '/case-studies')} className="link inline-flex min-h-11 items-center gap-2 self-start font-display font-semibold">
            {h.browseAll}
            <Icon name="arrowRight" className="size-4" />
          </Link>
          {/* The risk checker is English only for now. */}
          <Link href="/risk-checker" hrefLang="en" className="inline-flex min-h-11 items-center gap-2 self-start font-display text-muted hover:text-accent">
            {h.riskChecker}
            <Icon name="arrowRight" className="size-4 shrink-0" />
          </Link>
        </div>
      </section>

      {/* The numbers */}
      {stats && stats.totalCaseStudies > 0 && (
        <section aria-labelledby="numbers-title" className="bg-surface">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
            <h2 id="numbers-title" className="label">
              {h.numbers}
            </h2>
            <dl className="mt-10 grid gap-12 sm:grid-cols-3 sm:gap-8">
              <Stat label={h.documented} value={<CountUp value={stats.totalCaseStudies} />} />
              <Stat label={h.fundingLost} value={<CountUp value={stats.totalFundingLostUSD} format="usd" />} />
              <Stat
                label={h.lifespan}
                value={
                  stats.averageLifespanYears == null ? (
                    <span className="text-muted">{ui.unknown}</span>
                  ) : (
                    <>
                      <CountUp value={stats.averageLifespanYears} decimals={1} />
                      <span className="ml-2 font-display text-2xl font-extralight text-muted">{h.yearsUnit}</span>
                    </>
                  )
                }
              />
            </dl>
          </div>
        </section>
      )}

      {/* Why they died */}
      {reasons.length > 0 && (
        <section aria-labelledby="why-title" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div data-reveal="">
              <p className="label">{h.causesEyebrow}</p>
              <h2 id="why-title" className="mt-4 font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.02] font-extrabold tracking-tight">
                {h.causesTitle}
              </h2>
              <p className="mt-4 max-w-sm font-serif text-lg leading-relaxed text-muted">{h.causesBody}</p>
            </div>
            <ul className="space-y-1">
              {reasons.map((r) => (
                <li key={r.category} data-reveal="">
                  <Link
                    href={reasonHref(r.category, lang)}
                    className="group grid min-h-12 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-surface sm:grid-cols-[16rem_1fr_auto]"
                  >
                    <span className="flex items-center gap-2.5 font-display text-[0.95rem] font-medium group-hover:text-accent">
                      <ReasonIcon category={r.category} className="size-[1.1rem] shrink-0 text-accent" />
                      {label(ui, 'categories', r.category)}
                    </span>
                    <span className="col-span-2 row-start-2 h-2 rounded-full bg-surface sm:col-span-1 sm:row-start-auto group-hover:bg-paper" aria-hidden="true">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${(r.count / maxReason) * 100}%` }} />
                    </span>
                    <span className="col-start-2 row-start-1 font-mono text-sm tabular-nums sm:col-start-auto sm:row-start-auto">
                      {r.count}
                      <span className="sr-only">{ui.caseStudyWord(r.count)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Latest */}
      {/* data-nosnippet: keep individual case study text out of the home page's search snippet. */}
      <section aria-labelledby="latest-title" data-nosnippet="" className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 id="latest-title" className="font-display text-[clamp(2rem,4vw,3.25rem)] leading-none font-extrabold tracking-tight" data-reveal="">
            {h.latest}
          </h2>
          {latest.total > latest.items.length && (
            <Link href={localePath(lang, '/case-studies')} className="link inline-flex min-h-11 items-center gap-2 font-display font-semibold">
              {h.all(latest.total)}
              <Icon name="arrowRight" className="size-4" />
            </Link>
          )}
        </div>
        {latest.items.length > 0 ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {latest.items.map((cs) => (
              <li key={cs.slug}>
                <CaseStudyCard cs={cs} lang={lang} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-surface p-8 font-serif text-lg text-muted">{latest.unavailable ? h.unavailable : h.empty}</p>
        )}
      </section>

      {/* Browse by sector */}
      <section aria-labelledby="sectors-title" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <h2 id="sectors-title" className="label" data-reveal="">
          {h.bySector}
        </h2>
        <ul className="mt-6 flex flex-wrap gap-2.5" data-reveal="">
          {tax.sectors.map((s) => {
            const n = sectorCounts.get(s) ?? 0;
            return (
              <li key={s}>
                <Link
                  href={sectorHref(s, lang)}
                  className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-surface px-5 font-display font-medium transition-colors hover:bg-accent hover:text-on-accent"
                >
                  {label(ui, 'sectors', s)}
                  {n > 0 && <span className="font-mono text-xs tabular-nums opacity-70">{n}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-5 sm:px-8">
        <Undertakers lang={lang} />
      </section>
    </>
  );
}

function Stat({ label: statLabel, value }) {
  return (
    <div data-reveal="">
      <dt className="label">{statLabel}</dt>
      <dd className="mt-3 font-mono text-[clamp(2.75rem,6vw,4.5rem)] leading-none font-medium tracking-tight text-accent">{value}</dd>
    </div>
  );
}
