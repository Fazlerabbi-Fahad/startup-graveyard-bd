import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getSectorHubs, getSectorText } from '@/lib/api';
import { formatUsd, plural } from '@/lib/format';
import { hubDescription, hubHeading, hubSummary, hubTitle, riskCheckerHref, titleCase } from '@/lib/sectorHubs.mjs';
import { shortName } from '@/lib/seo';
import { SITE_NAME, SITE_NAME_FULL, SITE_TAGLINE, absoluteUrl } from '@/lib/site';
import { CaseStudyCard } from '@/components/CaseStudyCard';
import { Icon } from '@/components/Icons';
import { JsonLd } from '@/components/JsonLd';
import { ReasonIcon } from '@/components/ReasonIcon';
import { Sources } from '@/components/reading/Blocks';
import { Markdown } from '@/components/reading/Markdown';

// English only for now, so the text is written here and not in the dictionary (like /risk-checker), and there are no
// hreflang alternates. Everything about a sector comes from its published case studies, through lib/sectorHubs.mjs,
// except "What the cases have in common", which an editor writes in the admin (Sector Pages).

const findHub = async (slug) => {
  const hubs = await getSectorHubs();
  return { hub: hubs.find((h) => h.slug === slug), others: hubs.filter((h) => h.slug !== slug) };
};

export async function sectorHubMetadata(slug) {
  const { hub } = await findHub(slug);
  if (!hub) notFound();
  const title = hubTitle(hub);
  const description = hubDescription(hub);
  const images = [{ url: absoluteUrl('/opengraph-image'), width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` }];
  return {
    title,
    description,
    alternates: { canonical: hub.path },
    openGraph: { type: 'website', siteName: SITE_NAME_FULL, title, description, url: hub.path, locale: 'en_US', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export async function SectorHubView({ slug }) {
  const { hub, others } = await findHub(slug);
  if (!hub) notFound();
  const common = await getSectorText(hub.sector);

  const url = absoluteUrl(hub.path);
  const names = new Map(hub.cases.map((c) => [c.slug, shortName(c.name)]));
  // Shown as the breadcrumb and repeated in its JSON-LD.
  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Case studies', path: '/case-studies' },
    { name: titleCase(hub.name), path: hub.path },
  ];

  return (
    <div className="mx-auto max-w-7xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: hubHeading(hub),
          description: hubDescription(hub),
          url,
          inLanguage: 'en',
          isPartOf: { '@type': 'WebSite', name: SITE_NAME_FULL, url: absoluteUrl('/') },
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: hub.total,
            itemListElement: hub.cases.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, url: absoluteUrl(`/case-studies/${c.slug}`) })),
          },
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absoluteUrl(c.path) })),
        }}
      />

      <header>
        <nav aria-label="Breadcrumb" className="label mb-6">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {crumbs.map((c, i) =>
              i < crumbs.length - 1 ? (
                <li key={c.path} className="flex items-center gap-x-2">
                  <Link href={c.path} className="hover:text-accent">
                    {c.name}
                  </Link>
                  <span aria-hidden="true">/</span>
                </li>
              ) : (
                <li key={c.path} aria-current="page">
                  {c.name}
                </li>
              ),
            )}
          </ol>
        </nav>
        <h1 className="max-w-[24ch] text-h1 text-balance">{hubHeading(hub)}</h1>
        <p className="mt-4 max-w-measure text-small text-muted">Includes closed product lines and startups whose status is unconfirmed.</p>
        <p className="mt-6 max-w-measure text-body text-pretty">{hubSummary(hub)}</p>
        {hub.funding && (
          <p className="mt-4 max-w-measure text-body">
            Known funding: {formatUsd(hub.funding.usd)} in total, from the {hub.funding.cases} of {hub.total} cases with a confirmed figure.
          </p>
        )}
      </header>

      {hub.causes.length > 0 && (
        <section aria-labelledby="causes-title" className="mt-16">
          <h2 id="causes-title" className="text-h2">
            What killed them
          </h2>
          <div className="mt-3 max-w-measure space-y-2 text-body text-muted">
            <p>Based on {hub.total} published cases. These are documented examples, not statistics.</p>
            <p>
              A case can have several causes, so the counts overlap.{' '}
              {hub.ranked === 0
                ? 'None of these cases names a primary cause so far.'
                : hub.ranked < hub.total &&
                  `Only ${hub.ranked} of ${hub.total} cases ${hub.ranked === 1 ? 'names' : 'name'} a primary cause so far, so “Primary” is shown only for ${hub.ranked === 1 ? 'that one' : 'those'}.`}
            </p>
          </div>
          <ol className="mt-8 max-w-3xl space-y-8">
            {hub.causes.map((cause) => (
              <li key={cause.category}>
                <h3 className="flex items-start gap-2.5 text-h4">
                  <ReasonIcon category={cause.category} className="mt-0.5 size-5 shrink-0 text-accent" />
                  {cause.label}
                </h3>
                <p className="mt-1 text-body">
                  <span className="font-medium">
                    {cause.count} of {hub.total} cases
                  </span>
                  {cause.primary > 0 && ` · Primary in ${plural(cause.primary, 'case')}`}
                </p>
                <div className="mt-2 h-2 rounded-full bg-surface" aria-hidden="true">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(cause.count / hub.total) * 100}%` }} />
                </div>
                <ul className="mt-1 flex flex-wrap gap-x-5" aria-label={`Cases: ${cause.label}`}>
                  {cause.slugs.map((s) => (
                    <li key={s}>
                      <Link href={`/case-studies/${s}`} className="link inline-flex min-h-11 items-center text-small">
                        {names.get(s)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="cases-title" className="mt-20">
        <h2 id="cases-title" className="text-h2">
          The cases
        </h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hub.cases.map((cs) => (
            <li key={cs.slug}>
              <CaseStudyCard cs={cs} />
            </li>
          ))}
        </ul>
      </section>

      {common && (
        <section aria-labelledby="common-title" className="mt-20 max-w-[68ch]">
          <h2 id="common-title" className="mb-6 text-h2">
            What the cases have in common
          </h2>
          <Markdown>{common.text}</Markdown>
          {common.sources.length > 0 && <Sources sources={common.sources} />}
        </section>
      )}

      <section aria-labelledby="check-title" className="mt-20 rounded-3xl bg-surface p-6 sm:p-10">
        <h2 id="check-title" className="text-h2">
          Check your idea
        </h2>
        <p className="mt-3 max-w-measure text-body">Building something similar? Answer a few questions and see which of these cases your idea looks most like.</p>
        <Link href={riskCheckerHref(hub.sector)} className="link mt-4 inline-flex min-h-11 items-center gap-2 font-medium">
          Open the risk checker
          <Icon name="arrowRight" className="size-4" />
        </Link>
      </section>

      <nav aria-labelledby="more-title" className="mt-20">
        <h2 id="more-title" className="text-h2">
          Keep browsing
        </h2>
        <ul className="mt-4">
          {[...others.map((h) => [h.path, hubHeading(h)]), ['/case-studies', 'All case studies']].map(([path, text]) => (
            <li key={path}>
              <Link href={path} className="link inline-flex min-h-11 items-center gap-2 font-medium">
                {text}
                <Icon name="arrowRight" className="size-4 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
