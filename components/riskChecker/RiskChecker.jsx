'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { EXAMPLES, hasAnswers, keepKnownAnswers, matchCases, parseAnswers, serializeAnswers } from '@/lib/riskChecker/match.mjs';
import { Icon } from '@/components/Icons';

const h2 = 'font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-tight font-extrabold tracking-tight';
const pillBtn =
  'inline-flex min-h-11 items-center rounded-full px-4 font-display text-[0.95rem] font-semibold transition-colors disabled:cursor-default disabled:opacity-50';

const LABEL_TEXT = { strong: 'Strong match', partial: 'Partial match', weak: 'Weak match' };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** Sends a GA4 event when gtag is on the page (production with NEXT_PUBLIC_GA_ID set). Never throws. */
function track(name, params) {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') window.gtag('event', name, params);
  } catch {
    /* analytics must never break the page */
  }
}

/** @param {{ data: import('@/lib/riskChecker/types').RiskData }} props */
export function RiskChecker({ data }) {
  const [answers, setAnswers] = useState({});
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);

  // Read shared answers from the URL once, after hydration (the page itself is static).
  useEffect(() => {
    setAnswers(parseAnswers(window.location.search, data));
    setReady(true);
  }, [data]);

  // An example may name an option that was since removed in the admin: ignore that option.
  const examples = useMemo(() => EXAMPLES.map((ex) => ({ ...ex, answers: keepKnownAnswers(ex.answers, data) })).filter((ex) => hasAnswers(ex.answers)), [data]);

  const query = serializeAnswers(answers);
  const result = useMemo(() => matchCases(answers, data), [answers, data]);

  // Keep the URL in step with the answers so a result can be shared.
  useEffect(() => {
    if (!ready) return;
    const url = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    window.history.replaceState(window.history.state, '', url);
  }, [query, ready]);

  // Analytics, debounced so clicking through chips sends one event.
  const industries = (answers.industry ?? []).join(',');
  useEffect(() => {
    if (!ready || !result.answered) return;
    const t = setTimeout(() => {
      track('risk_check_run', { industries });
      if (result.thin) track('risk_check_thin', { industries });
    }, 1000);
    return () => clearTimeout(t);
  }, [query, ready, industries, result.answered, result.thin]);

  function toggle(input, key) {
    setAnswers((prev) => {
      const current = prev[input] ?? [];
      const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
      return { ...prev, [input]: next };
    });
  }

  async function copyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    track('risk_check_share', { industries });
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const answered = hasAnswers(answers);

  // Only when the API couldn't be reached during the build; the next refresh fills the page in.
  if (!data.cases.length) {
    return (
      <p role="status" className="mt-12 max-w-[62ch] rounded-3xl bg-surface p-6 font-serif text-lg leading-relaxed sm:p-10">
        The risk checker is being updated. Please try again in a little while.
      </p>
    );
  }

  return (
    <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-16">
      {/* ── Questions ── */}
      <section aria-labelledby="rc-questions" className="min-w-0">
        <h2 id="rc-questions" className="sr-only">
          Describe your idea
        </h2>

        <div>
          <p className="label mb-3">Try an example</p>
          <div className="flex flex-wrap gap-2">
            {examples.map((ex) => (
              <button key={ex.id} type="button" onClick={() => setAnswers(ex.answers)} className={`${pillBtn} bg-surface hover:bg-ink hover:text-paper`}>
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 space-y-8">
          {/* Question order is set in the admin, and arrives as the order of these keys. */}
          {Object.entries(data.inputs).map(([input, { label, options }]) => {
            if (!Object.keys(options).length) return null;
            const chosen = answers[input] ?? [];
            return (
              <fieldset key={input}>
                <legend className="label mb-3">
                  {label} <span className="normal-case">(choose any)</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(options).map(([key, text]) => {
                    const on = chosen.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(input, key)}
                        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-left font-display text-[0.95rem] transition-colors ${
                          on ? 'bg-ink text-paper' : 'bg-surface hover:text-accent'
                        }`}
                      >
                        {on && <Icon name="check" className="size-4 shrink-0" />}
                        {text}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap gap-2">
          <button type="button" onClick={() => setAnswers({})} disabled={!answered} className={`${pillBtn} bg-surface hover:bg-ink hover:text-paper`}>
            Clear all
          </button>
          <button type="button" onClick={copyLink} disabled={!answered} className={`${pillBtn} gap-2 bg-ink text-paper hover:bg-accent hover:text-on-accent`}>
            <Icon name={copied ? 'check' : 'link'} className="size-4" />
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      </section>

      {/* ── Results ── */}
      <section aria-labelledby="rc-results" className="min-w-0">
        <h2 id="rc-results" className="label">
          What the archive shows
        </h2>
        <div aria-live="polite">
          {!result.answered ? <EmptyState examples={examples} onPick={setAnswers} /> : <Results result={result} data={data} />}
        </div>
      </section>
    </div>
  );
}

function EmptyState({ examples, onPick }) {
  return (
    <div className="mt-6 rounded-3xl bg-surface p-6 sm:p-10">
      <p className="font-display text-2xl font-extrabold tracking-tight">Nothing chosen yet</p>
      <p className="mt-3 font-serif text-lg leading-relaxed text-muted">
        Pick an example to see how it works, or choose the answers that describe your idea. Results appear here as you go.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {examples.map((ex) => (
          <button key={ex.id} type="button" onClick={() => onPick(ex.answers)} className={`${pillBtn} bg-paper hover:bg-ink hover:text-paper`}>
            {ex.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Results({ result, data }) {
  const { shown, strong, partial, total, thin, themeGroups, questions } = result;
  return (
    <div className="mt-6 space-y-16">
      {/* 1. Summary */}
      <p className="font-display text-[clamp(1.35rem,2.4vw,1.75rem)] leading-snug font-bold tracking-tight text-balance">
        {plural(strong, 'strong match', 'strong matches')} and {plural(partial, 'partial match', 'partial matches')}{' '}
        <span className="text-muted">out of {plural(total, 'case study', 'case studies')}.</span>
      </p>

      {/* 2. Thin-match notice */}
      {thin && (
        <div className="rounded-3xl bg-surface p-6 sm:p-8">
          <p className="font-serif text-lg leading-relaxed">
            Few cases look like this idea. That is not a signal that your idea is safe. It means the archive has not covered startups like
            yours yet.
          </p>
          <p className="mt-4">
            <Link href="/contact?topic=suggestion" className="link font-display font-semibold">
              Know a failed startup like this? Suggest it.
            </Link>
          </p>
        </div>
      )}

      {/* 3. Cases */}
      {shown.length > 0 && (
        <section aria-labelledby="rc-cases">
          <h3 id="rc-cases" className={h2}>
            {thin ? 'Closest historical cases' : 'Relevant historical cases'}
          </h3>
          <ul className="mt-6 grid gap-4">
            {shown.map((m) => (
              <CaseCard key={m.case.slug} m={m} />
            ))}
          </ul>
        </section>
      )}

      {/* 4. Risks by theme */}
      {themeGroups.length > 0 && (
        <section aria-labelledby="rc-risks">
          <h3 id="rc-risks" className={h2}>
            Business risks documented in these cases
          </h3>
          <ul className="mt-6 space-y-8">
            {themeGroups.map((g) => (
              <li key={g.theme}>
                <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-display text-xl font-bold tracking-tight">{g.label}</span>
                  <span className="label">
                    {g.kind === 'matched'
                      ? `${g.count} of ${plural(g.of, 'case', 'cases')}`
                      : g.kind === 'dependency'
                        ? 'you listed this dependency'
                        : `seen in ${g.count} of ${plural(g.of, 'case', 'cases')} overall`}
                  </span>
                </p>
                {g.risks.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 font-serif text-[1.075rem] leading-relaxed marker:text-muted">
                    {g.risks.map((r) => (
                      <li key={`${r.slug}-${r.text}`}>
                        {r.text} <span className="text-muted">({r.caseName})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 5. Questions */}
      {questions.length > 0 && (
        <section aria-labelledby="rc-questions-list">
          <h3 id="rc-questions-list" className={h2}>
            Questions to answer before you launch
          </h3>
          <ol className="mt-6 space-y-5">
            {questions.map((q, i) => (
              <li key={q.theme} className="grid grid-cols-[2.5rem_1fr] gap-3">
                <span className="font-mono text-lg font-medium text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <p className="font-serif text-[1.15rem] leading-relaxed">{q.question}</p>
                  <p className="label mt-1.5">{q.label}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 6. Sources */}
      {shown.length > 0 && (
        <section aria-labelledby="rc-sources">
          <h3 id="rc-sources" className={h2}>
            Sources behind these lessons
          </h3>
          <ul className="mt-6 space-y-4">
            {shown.map(({ case: c }) => (
              <li key={c.slug} className="font-serif text-[1.075rem] leading-relaxed">
                <a href={c.mainSource.url} target="_blank" rel="noopener noreferrer" className="link break-words">
                  {c.mainSource.title}
                  <Icon name="external" className="ml-1 inline size-3.5 align-baseline" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <br />
                <Link href={`/case-studies/${c.slug}#sources`} className="font-display text-[0.95rem] text-muted hover:text-accent">
                  All sources for {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 7. Disclaimer */}
      <p className="border-t border-rule pt-6 font-serif text-base text-muted">
        Learning tool based on the case studies in this archive. It does not predict success or failure and is not investment advice.
      </p>
    </div>
  );
}

function CaseCard({ m }) {
  const c = m.case;
  return (
    <li className="rounded-3xl bg-surface p-6 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <h4 className="min-w-0 font-display text-2xl leading-tight font-extrabold tracking-tight">
          <Link href={`/case-studies/${c.slug}`} onClick={() => track('risk_check_case_click', { slug: c.slug })} className="hover:text-accent">
            {c.name}
          </Link>
        </h4>
        <p className="shrink-0 text-right">
          <span className="font-mono text-xl font-medium tabular-nums">{m.percent}%</span>
          <span className={`label ml-2 ${m.label === 'strong' ? '!text-accent' : ''}`}>{LABEL_TEXT[m.label]}</span>
        </p>
      </div>
      <p className="label mt-2">{[c.sector, c.years, c.outcome].filter(Boolean).join(' · ')}</p>
      {m.shared.length > 0 && (
        <div className="mt-4">
          <p className="sr-only">Answers in common:</p>
          <ul className="flex flex-wrap gap-1.5">
            {m.shared.map((s) => (
              <li key={`${s.input}-${s.key}`} className="rounded-full bg-paper px-3 py-1 font-display text-sm">
                {s.label}
              </li>
            ))}
          </ul>
        </div>
      )}
      {c.causesInferred && <p className="mt-4 font-serif text-[0.95rem] text-muted italic">Causes in this case are inferred, not reported</p>}
    </li>
  );
}
