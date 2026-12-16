import { INPUT_ORDER, validateRiskData } from './match.mjs';

/** @typedef {import('./types').RiskData} RiskData */

const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const filterEntries = (obj, keep) => Object.fromEntries(Object.entries(isObject(obj) ? obj : {}).filter(([k, v]) => keep(k, v)));

/**
 * Makes data from the API safe to match against: anything validateRiskData() would reject is left out, and all
 * six inputs are always present (with no options if the API didn't send them).
 * @param {unknown} raw
 * @returns {{ data: RiskData, problems: string[] }}
 */
export function cleanRiskData(raw) {
  const problems = validateRiskData(raw);
  const src = isObject(raw) ? raw : {};

  // Known inputs in the order the API sent them, then any that are missing.
  const sent = isObject(src.inputs) ? src.inputs : {};
  const order = [...new Set([...Object.keys(sent).filter((k) => INPUT_ORDER.includes(k)), ...INPUT_ORDER])];
  const inputs = Object.fromEntries(
    order.map((key) => {
      const { label, weight, options } = isObject(sent[key]) ? sent[key] : {};
      return [key, { label: label || key, weight: weight > 0 ? weight : 1, options: filterEntries(options, (_, text) => Boolean(text)) }];
    }),
  );
  const themes = filterEntries(src.themes, (_, t) => Boolean(t?.label && t?.question));
  const hasOption = (input, key) => Object.hasOwn(inputs[input].options, key);
  const hasTheme = (key) => Object.hasOwn(themes, key);

  const seen = new Set();
  const cases = (Array.isArray(src.cases) ? src.cases : [])
    .filter((c) => {
      const ok = c?.slug && c.name && !seen.has(c.slug) && c.mainSource?.title && /^https?:\/\//.test(c.mainSource.url ?? '');
      if (ok) seen.add(c.slug);
      return ok;
    })
    .map((c) => ({
      ...c,
      sector: c.sector || '',
      years: c.years || '',
      outcome: c.outcome || '',
      causesInferred: c.causesInferred === true,
      tags: Object.fromEntries(
        INPUT_ORDER.map((key) => [key, (Array.isArray(c.tags?.[key]) ? c.tags[key] : []).filter((v) => hasOption(key, v))]),
      ),
      risks: (Array.isArray(c.risks) ? c.risks : []).filter((r) => r?.text && hasTheme(r.theme)),
    }));

  return {
    data: {
      inputs,
      themes,
      dependencyToTheme: filterEntries(src.dependencyToTheme, (dep, theme) => hasOption('dependencies', dep) && hasTheme(theme)),
      cases,
    },
    problems,
  };
}
