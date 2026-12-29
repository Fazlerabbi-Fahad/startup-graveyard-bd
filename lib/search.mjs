// Text search for the archive. The first pass is the API's own search (name, tagline and executive summary). Only
// when that finds nothing do we look for near misses in the names, sectors and causes. Pure functions, so they run
// on the server and under `node --test`.

/** Longest query that is matched; anything after this is ignored. */
export const MAX_QUERY = 100;

/** The part of a query used for matching, counted in characters so none is cut in half. */
export const capQuery = (q = '') => [...String(q).trim()].slice(0, MAX_QUERY).join('');

/**
 * Lowercase words separated by single spaces, with punctuation gone. Combining marks (\p{M}) stay: they are
 * Bangla's vowel signs. Apostrophes and the invisible Bangla joiners sit inside words, so they don't split them.
 */
export const normalise = (text = '') =>
  String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’\u200b-\u200d]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim();

const squash = (text) => text.replaceAll(' ', '');
const lengthOf = (word) => [...word].length;

/** Typos allowed in a query word of this many characters. */
export const allowedTypos = (length) => (length < 4 ? 0 : length < 8 ? 1 : 2);

/** Edits needed to turn `a` into `b`; swapping two neighbouring letters counts as one. */
export function typoDistance(a, b) {
  const s = [...a];
  const t = [...b];
  let beforeLast = [];
  let last = t.map((_, j) => j + 1);
  last.unshift(0);
  for (let i = 1; i <= s.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= t.length; j += 1) {
      const same = s[i - 1] === t[j - 1];
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && s[i - 1] === t[j - 2] && s[i - 2] === t[j - 1]) row[j] = Math.min(row[j], beforeLast[j - 2] + 1);
    }
    beforeLast = last;
    last = row;
  }
  return last[t.length];
}

/** Typos between a query term and the closest candidate, or Infinity when none is close enough. */
function closest(term, candidates) {
  const allowed = allowedTypos(lengthOf(term));
  let best = Infinity;
  for (const c of candidates) {
    if (Math.abs(lengthOf(c) - lengthOf(term)) <= allowed) best = Math.min(best, typoDistance(term, c));
  }
  return best <= allowed ? best : Infinity;
}

const wordsOf = (texts) => [...new Set(texts.flatMap((t) => normalise(t).split(' ')).filter(Boolean))];
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

/** "HungryNaki (হাংরিনাকি; hungrynaki.com)" holds three names; each is compared on its own, and so is the whole. */
const namesOf = (c) => [c.name, c.name_bn, c.slug].filter(Boolean).flatMap((n) => [n, ...n.split(/[(),;]|\bformerly\b/i)]);

/**
 * Cases whose name, slug, sector or causes are a few typos away from the query. Name matches come first, then
 * sector and cause matches, closest first; ties keep the order of `cases`.
 * @param {import('./heatmap.mjs').ArchiveCase[]} cases
 * @param {string} q
 * @param {(group: 'sectors' | 'categories', value: string) => string} [label] The page's own (Bangla) sector and cause names.
 * @returns {string[]} slugs
 */
export function closeMatches(cases, q, label = (_, value) => value) {
  const query = normalise(capQuery(q));
  const squashed = squash(query);
  const words = query.split(' ').filter(Boolean);
  // Too short to have typos in. This also stops filler words ("of", "and") from matching half the causes.
  if (lengthOf(squashed) < 4) return [];
  const hasLongWord = words.some((w) => lengthOf(w) >= 4);

  return cases
    .map((c) => {
      const names = namesOf(c);
      const nameWords = wordsOf(names);
      const inName = Math.min(
        closest(squashed, names.map((n) => squash(normalise(n)))),
        hasLongWord ? sum(words.map((w) => closest(w, nameWords))) : Infinity,
      );
      if (inName < Infinity) return { slug: c.slug, tier: 0, typos: inName };
      if (!hasLongWord) return null;

      const tags = [['sectors', c.atAGlance?.sector], ...(c.causes ?? []).map((x) => ['categories', x.category])]
        // "Other" is a catch-all, not something a reader looks for.
        .filter(([, value]) => value && value !== 'Other')
        .flatMap(([group, value]) => [value, label(group, value)]);
      const anyWords = [...nameWords, ...wordsOf(tags)];
      const typos = sum(words.map((w) => closest(w, anyWords)));
      return typos < Infinity ? { slug: c.slug, tier: 1, typos } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.tier - b.tier || a.typos - b.typos)
    .map((m) => m.slug);
}

/**
 * The one place a text search is decided. `exact` is what the API found; close matches are tried only if that is empty.
 * @returns {{ slugs: string[], close: boolean }} `close` is true when these are near misses, in ranked order.
 */
export function matchCases(cases, q, exact, label) {
  if (exact.length) return { slugs: exact, close: false };
  const slugs = closeMatches(cases, q, label);
  return { slugs, close: slugs.length > 0 };
}
