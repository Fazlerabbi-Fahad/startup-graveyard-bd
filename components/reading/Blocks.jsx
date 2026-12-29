import Link from 'next/link';
import { formatLooseDate, formatNumber, formatUsd, reasonHref } from '@/lib/format';
import { getUi, label } from '@/lib/i18n';
import { ReasonIcon } from '../ReasonIcon';
import { Icon } from '../Icons';
import { EnglishOnly, Txt } from '../Notices';
import { InlineMarkdown } from './Markdown';

/** Section wrapper: H2 with a hover/focus-visible anchor link. Only the heading reveals; text never waits. */
export function Section({ id, index, title, children, className = '', lang = 'en' }) {
  const ui = getUi(lang);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-32 lg:scroll-mt-24 ${className}`}>
      <div data-reveal="" className="group mb-6 flex items-baseline gap-4">
        <span className="label shrink-0 tabular-nums" aria-hidden="true">
          {String(index).padStart(2, '0')}
        </span>
        <h2 id={`${id}-title`} className="text-h2 text-balance">
          {title}
          <a
            href={`#${id}`}
            className="ml-2 inline-flex size-8 translate-y-[-0.1em] items-center justify-center rounded-full align-middle text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-accent focus-visible:opacity-100"
            aria-label={ui.cs.linkToSection(title)}
          >
            <Icon name="hash" className="size-4" />
          </a>
        </h2>
      </div>
      {children}
    </section>
  );
}

function Unknown({ ui }) {
  return <span className="text-muted">{ui.unknown}</span>;
}

/** Two-column fact grid. Every row always shows; missing values read "Unknown". `sectorHref` links the sector's own page. */
export function AtAGlance({ g = {}, sectorHref, lang = 'en' }) {
  const ui = getUi(lang);
  const rowsUi = ui.cs.glanceRows;
  const yearsActive = g.foundedYear && g.shutDownYear ? `${g.foundedYear}–${g.shutDownYear}` : g.foundedYear ? `${g.foundedYear}–` : null;
  const rows = [
    [
      rowsUi.sector,
      g.sector && sectorHref ? (
        <Link href={sectorHref} className="link">
          {label(ui, 'sectors', g.sector)}
        </Link>
      ) : g.sector ? (
        label(ui, 'sectors', g.sector)
      ) : null,
    ],
    [rowsUi.city, g.city ? label(ui, 'cities', g.city) : null],
    [rowsUi.yearsActive, yearsActive],
    [rowsUi.lifespan, g.lifespanYears != null ? ui.years(g.lifespanYears) : null],
    [rowsUi.funding, g.fundingAmountUSD != null ? formatUsd(g.fundingAmountUSD) : null],
    [rowsUi.rounds, g.fundingRounds != null ? formatNumber(g.fundingRounds) : null],
    [rowsUi.peak, g.peakTeamSize != null ? ui.people(formatNumber(g.peakTeamSize)) : null],
    [rowsUi.outcome, g.outcome ? label(ui, 'outcomes', g.outcome) : null],
    [
      rowsUi.founders,
      g.founders?.length ? (
        <ul className="space-y-0.5">
          {g.founders.map((f, i) => (
            <li key={`${f.name}-${i}`}>
              {f.name}
              {f.role && <span className="text-muted">, {f.role}</span>}
            </li>
          ))}
        </ul>
      ) : null,
      true,
    ],
    [rowsUi.investors, g.investors?.length ? g.investors.join(', ') : null, true],
  ];

  return (
    <section aria-labelledby="glance-title" className="rounded-3xl bg-surface p-6 sm:p-8">
      <h2 id="glance-title" className="label">
        {ui.cs.glance}
      </h2>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5">
        {rows.map(([rowLabel, value, wide]) => (
          <div key={rowLabel} className={wide ? 'col-span-2' : ''}>
            <dt className="label">{rowLabel}</dt>
            <dd className="mt-1 text-body font-medium">{value ?? <Unknown ui={ui} />}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function ReasonTags({ reasons = [], lang = 'en' }) {
  const ui = getUi(lang);
  const unique = [...new Set(reasons.map((r) => r.category))];
  if (!unique.length) return null;
  return (
    <div>
      <p className="label mb-3">{ui.cs.whyFailed}</p>
      <ul className="flex flex-wrap gap-2">
        {unique.map((c) => (
          <li key={c}>
            <Link
              href={reasonHref(c, lang)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-small transition-colors hover:bg-accent hover:text-on-accent"
            >
              <ReasonIcon category={c} className="size-4" />
              {label(ui, 'categories', c)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** `items` come from localizeCaseStudy(): each `event` is { text, englishOnly }. */
export function Timeline({ items = [], lang = 'en' }) {
  const ui = getUi(lang);
  return (
    <ol className="relative ml-2 border-l-2 border-rule">
      {items.map((t, i) => (
        <li key={`${t.year}-${t.month ?? 0}-${i}`} className="relative pb-8 pl-8 last:pb-0">
          <span aria-hidden="true" className="absolute top-2 -left-[7px] size-3 rounded-full bg-accent ring-4 ring-paper" />
          <p className="label">
            {t.month ? `${ui.monthsShort[t.month - 1]} ` : ''}
            {t.year}
          </p>
          <p className="mt-1 text-body">
            <Txt value={t.event} />
          </p>
        </li>
      ))}
    </ol>
  );
}

/** `reasons` come from localizeCaseStudy(): each `summary` is { text, englishOnly }. */
export function ReasonCards({ reasons = [], lang = 'en' }) {
  const ui = getUi(lang);
  return (
    <ul className="mb-10 grid grid-cols-[minmax(0,1fr)] gap-3">
      {reasons.map((r, i) => (
        <li key={`${r.category}-${i}`} className="min-w-0 rounded-2xl bg-surface p-5 sm:p-6">
          <p className="flex items-center gap-2.5 text-h4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-accent">
              <ReasonIcon category={r.category} className="size-[1.1rem]" />
            </span>
            {label(ui, 'categories', r.category)}
          </p>
          {r.summary?.text && (
            <p className="mt-3 text-body break-words [&_a]:text-accent [&_a]:underline">
              {/* Summaries cite their sources as Markdown links. */}
              <span lang={r.summary.englishOnly ? 'en' : undefined}>
                <InlineMarkdown>{r.summary.text}</InlineMarkdown>
              </span>
              {r.summary.englishOnly && <EnglishOnly />}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The most shareable part: a highlighted numbered callout. `lessons` are { text, englishOnly } items. */
export function Lessons({ lessons = [], lang = 'en' }) {
  const ui = getUi(lang);
  return (
    <div className="rounded-3xl bg-surface p-7 sm:p-10">
      <p className="label">{ui.cs.takeaways}</p>
      <ol className="mt-6 space-y-6">
        {lessons.map((l, i) => (
          <li key={i} className="grid grid-cols-[2.5rem_1fr] gap-3 sm:grid-cols-[3rem_1fr]">
            <span className="text-h4 text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
            <p className="text-h4 text-balance">
              <Txt value={l} />
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Sources({ sources = [], lastVerifiedAt, lang = 'en' }) {
  const ui = getUi(lang);
  return (
    <div className="mt-10">
      <h3 className="label mb-4">{ui.cs.sourcesLabel}</h3>
      <ol className="space-y-4">
        {sources.map((s, i) => {
          const meta = [s.publisher, formatLooseDate(s.date, ui.months)].filter(Boolean).join(' · ');
          return (
            <li key={`${s.url}-${i}`} className="grid grid-cols-[2rem_1fr] gap-2">
              <span className="text-small text-muted tabular-nums">{i + 1}.</span>
              <div>
                {/* Source titles stay as published (usually English). */}
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="link text-body break-words">
                  {s.title}
                  <span className="sr-only">{ui.opensInNewTab}</span>
                </a>
                {meta && <p className="meta mt-1">{meta}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      {lastVerifiedAt && <p className="meta mt-6">{ui.cs.factsVerified(lastVerifiedAt)}</p>}
    </div>
  );
}

export function Competitors({ competitors = [], lang = 'en' }) {
  const ui = getUi(lang);
  return (
    <ul className="flex flex-wrap gap-2">
      {competitors.map((c, i) => (
        <li key={`${c.name}-${i}`}>
          {c.url ? (
            <a
              href={c.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-surface px-4 font-medium hover:text-accent"
            >
              {c.name}
              <Icon name="external" className="size-3.5 text-muted" />
              <span className="sr-only">{ui.opensInNewTab}</span>
            </a>
          ) : (
            <span className="inline-flex min-h-11 items-center rounded-full bg-surface px-4 font-medium">{c.name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
