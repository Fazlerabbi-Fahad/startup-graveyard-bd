// Rule-based matching for /risk-checker. Pure functions only (no React, no Next, no I/O), so it runs in the
// browser and under `node --test`. Types: ./types.d.ts.

/** @typedef {import('./types').RiskData} RiskData */
/** @typedef {import('./types').Answers} Answers */
/** @typedef {import('./types').InputKey} InputKey */
/** @typedef {import('./types').CaseMatch} CaseMatch */
/** @typedef {import('./types').ThemeGroup} ThemeGroup */
/** @typedef {import('./types').MatchResult} MatchResult */

/** @type {InputKey[]} The order the questions are shown in. */
export const INPUT_ORDER = ['industry', 'model', 'customer', 'revenue', 'acquisition', 'dependencies'];

export const STRONG = 0.6;
export const PARTIAL = 0.35;
const FALLBACK_MIN = 0.15;
const INDUSTRY_PENALTY = 0.6;
const MAX_SHOWN = 5;
const MIN_SHOWN = 3;
const MAX_QUESTIONS = 7;
const THIN_EXTRA_THEMES = ['funding', 'competition'];

/** @type {{ id: string, label: string, answers: Answers }[]} */
export const EXAMPLES = [
  {
    id: 'advance-ecom',
    label: 'Advance-payment e-commerce',
    answers: {
      industry: ['ecom'],
      model: ['ownretail'],
      customer: ['urban'],
      revenue: ['margin'],
      acquisition: ['discounts'],
      dependencies: ['advance', 'delivery'],
    },
  },
  {
    id: 'women-ride',
    label: 'Women-only ride app',
    answers: { industry: ['mobility'], model: ['ondemand'], customer: ['women'], revenue: ['fees', 'commission'], dependencies: ['supply', 'licence'] },
  },
  {
    id: 'music-app',
    label: 'Bangla music app',
    answers: {
      industry: ['media'],
      model: ['free'],
      customer: ['youth'],
      revenue: ['ads', 'paid'],
      acquisition: ['social'],
      dependencies: ['platform', 'funding'],
    },
  },
  {
    id: 'saas-shops',
    label: 'SaaS for small shops',
    answers: { industry: ['saas'], model: ['b2b'], customer: ['smb'], revenue: ['paid'], acquisition: ['organic'], dependencies: ['funding'] },
  },
];

/** Label for a match value. */
export const matchLabel = (m) => (m >= STRONG ? 'strong' : m >= PARTIAL ? 'partial' : 'weak');

/** True when at least one group has a choice. */
export const hasAnswers = (answers = {}) => INPUT_ORDER.some((k) => (answers[k]?.length ?? 0) > 0);

/**
 * Checks the data's cross-references. Returns a list of problems (empty when valid).
 * @param {RiskData} data
 * @returns {string[]}
 */
export function validateRiskData(data) {
  const problems = [];
  if (!data || typeof data !== 'object') return ['Data is not an object'];
  const { inputs, themes, dependencyToTheme, cases } = data;

  for (const key of INPUT_ORDER) {
    const input = inputs?.[key];
    if (!input) {
      problems.push(`inputs.${key} is missing`);
      continue;
    }
    if (typeof input.label !== 'string' || !input.label) problems.push(`inputs.${key}.label is missing`);
    if (typeof input.weight !== 'number' || !(input.weight > 0)) problems.push(`inputs.${key}.weight must be a positive number`);
    if (!input.options || typeof input.options !== 'object' || !Object.keys(input.options).length) problems.push(`inputs.${key}.options is empty`);
  }
  for (const key of Object.keys(inputs ?? {})) if (!INPUT_ORDER.includes(key)) problems.push(`inputs.${key} is not a known input`);

  for (const [key, t] of Object.entries(themes ?? {})) {
    if (!t?.label) problems.push(`themes.${key}.label is missing`);
    if (!t?.question) problems.push(`themes.${key}.question is missing`);
  }

  const depOptions = inputs?.dependencies?.options ?? {};
  for (const [dep, theme] of Object.entries(dependencyToTheme ?? {})) {
    if (!(dep in depOptions)) problems.push(`dependencyToTheme.${dep}: "${dep}" is not a dependencies option`);
    if (!themes?.[theme]) problems.push(`dependencyToTheme.${dep}: theme "${theme}" does not exist`);
  }

  if (!Array.isArray(cases)) return [...problems, 'cases is not an array'];
  const seen = new Set();
  cases.forEach((c, i) => {
    const at = `cases[${i}]${c?.slug ? ` (${c.slug})` : ''}`;
    for (const field of ['slug', 'name']) {
      if (typeof c?.[field] !== 'string' || !c[field]) problems.push(`${at}.${field} is missing`);
    }
    // Optional on a case study, so these may be empty; the card leaves out what is missing.
    for (const field of ['sector', 'years', 'outcome']) {
      if (typeof c?.[field] !== 'string') problems.push(`${at}.${field} is not text`);
    }
    if (typeof c?.causesInferred !== 'boolean') problems.push(`${at}.causesInferred must be true or false`);
    if (c?.slug) {
      if (seen.has(c.slug)) problems.push(`${at}: duplicate slug`);
      seen.add(c.slug);
    }
    for (const [group, values] of Object.entries(c?.tags ?? {})) {
      if (!inputs?.[group]) {
        problems.push(`${at}.tags.${group} is not a known input`);
        continue;
      }
      if (!Array.isArray(values)) {
        problems.push(`${at}.tags.${group} is not an array`);
        continue;
      }
      for (const v of values) if (!(v in inputs[group].options)) problems.push(`${at}.tags.${group}: "${v}" is not a valid option`);
    }
    if (!Array.isArray(c?.risks)) problems.push(`${at}.risks is not an array`);
    else
      c.risks.forEach((r, j) => {
        if (!r?.text) problems.push(`${at}.risks[${j}].text is missing`);
        if (!themes?.[r?.theme]) problems.push(`${at}.risks[${j}]: theme "${r?.theme}" does not exist`);
      });
    if (!c?.mainSource?.title || !/^https?:\/\//.test(c?.mainSource?.url ?? '')) problems.push(`${at}.mainSource needs a title and an http(s) url`);
  });
  return problems;
}

/**
 * Keeps only the cases whose slug is in `publishedSlugs`.
 * @param {RiskData} data
 * @param {Iterable<string>} publishedSlugs
 * @returns {RiskData}
 */
export function filterPublished(data, publishedSlugs) {
  const ok = new Set(publishedSlugs);
  return { ...data, cases: data.cases.filter((c) => ok.has(c.slug)) };
}

/**
 * The same answers without any option the data no longer has.
 * @param {Answers} answers
 * @param {RiskData} data
 * @returns {Answers}
 */
export function keepKnownAnswers(answers, data) {
  /** @type {Answers} */
  const known = {};
  for (const key of INPUT_ORDER) {
    const values = [...new Set(answers[key] ?? [])].filter((v) => Object.hasOwn(data.inputs[key].options, v));
    if (values.length) known[key] = values;
  }
  return known;
}

/**
 * Reads answers from a query string such as "?industry=ecom&dependencies=advance,delivery". Unknown keys are dropped.
 * @param {string | URLSearchParams} search
 * @param {RiskData} data
 * @returns {Answers}
 */
export function parseAnswers(search, data) {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const asked = Object.fromEntries(INPUT_ORDER.map((key) => [key, (params.get(key) ?? '').split(',').map((v) => v.trim())]));
  return keepKnownAnswers(asked, data);
}

/**
 * The query string for a set of answers, without the leading "?" ("" when empty). Commas stay readable.
 * @param {Answers} answers
 */
export function serializeAnswers(answers) {
  return INPUT_ORDER.filter((k) => answers[k]?.length)
    .map((k) => `${k}=${answers[k].map(encodeURIComponent).join(',')}`)
    .join('&');
}

/**
 * Scores every case against the answers and builds the risk themes and questions.
 * @param {Answers} answers
 * @param {RiskData} data Already filtered to published cases.
 * @returns {MatchResult}
 */
export function matchCases(answers = {}, data) {
  const total = data.cases.length;
  const answered = hasAnswers(answers);
  if (!answered) {
    return { answered, total, ranked: [], shown: [], strong: 0, partial: 0, thin: false, themeGroups: [], questions: [] };
  }

  const picked = Object.fromEntries(INPUT_ORDER.map((k) => [k, [...new Set(answers[k] ?? [])]]));

  /** @type {CaseMatch[]} */
  const ranked = data.cases
    .map((c) => {
      let score = 0;
      let max = 0;
      const shared = [];
      for (const key of INPUT_ORDER) {
        const mine = picked[key];
        if (!mine.length) continue;
        const theirs = new Set(c.tags?.[key] ?? []);
        const common = mine.filter((v) => theirs.has(v));
        const { weight, options } = data.inputs[key];
        score += weight * (common.length / mine.length);
        max += weight;
        for (const v of common) shared.push({ input: key, key: v, label: options[v] });
      }
      let match = max ? score / max : 0;
      if (picked.industry.length && !picked.industry.some((v) => (c.tags?.industry ?? []).includes(v))) match *= INDUSTRY_PENALTY;
      return { case: c, match, percent: Math.round(match * 100), label: matchLabel(match), shared };
    })
    // Array#sort is stable, so equal matches keep the data file's order.
    .sort((a, b) => b.match - a.match);

  const strong = ranked.filter((r) => r.label === 'strong').length;
  const partial = ranked.filter((r) => r.label === 'partial').length;
  const thin = strong + partial < MIN_SHOWN;

  let shown = ranked.filter((r) => r.match >= PARTIAL).slice(0, MAX_SHOWN);
  if (shown.length < MIN_SHOWN) shown = ranked.filter((r) => r.match >= FALLBACK_MIN).slice(0, MIN_SHOWN);

  // Themes from the shown cases, grouped, most common first (ties keep first-seen order).
  /** @type {Map<string, ThemeGroup>} */
  const groups = new Map();
  for (const r of shown) {
    const seenHere = new Set();
    for (const risk of r.case.risks) {
      const t = data.themes[risk.theme];
      if (!t) continue;
      if (!groups.has(risk.theme)) {
        groups.set(risk.theme, { theme: risk.theme, label: t.label, question: t.question, kind: 'matched', count: 0, of: shown.length, risks: [] });
      }
      const g = groups.get(risk.theme);
      if (!seenHere.has(risk.theme)) g.count += 1;
      seenHere.add(risk.theme);
      g.risks.push({ text: risk.text, caseName: r.case.name, slug: r.case.slug });
    }
  }
  const themeGroups = [...groups.values()].sort((a, b) => b.count - a.count);
  const present = new Set(themeGroups.map((g) => g.theme));

  // Dependencies the founder listed that map to a theme the shown cases don't cover.
  for (const dep of picked.dependencies) {
    const theme = data.dependencyToTheme[dep];
    const t = theme && data.themes[theme];
    if (!t || present.has(theme)) continue;
    themeGroups.push({ theme, label: t.label, question: t.question, kind: 'dependency', count: 0, of: shown.length, risks: [] });
    present.add(theme);
  }

  // Thin match: add the most common failure themes across the whole archive.
  if (thin) {
    for (const theme of THIN_EXTRA_THEMES) {
      const t = data.themes[theme];
      if (!t || present.has(theme)) continue;
      const count = data.cases.filter((c) => c.risks.some((r) => r.theme === theme)).length;
      themeGroups.push({ theme, label: t.label, question: t.question, kind: 'overall', count, of: total, risks: [] });
      present.add(theme);
    }
  }

  const questions = themeGroups.slice(0, MAX_QUESTIONS).map((g) => ({ theme: g.theme, question: g.question, label: g.label }));

  return { answered, total, ranked, shown, strong, partial, thin, themeGroups, questions };
}
