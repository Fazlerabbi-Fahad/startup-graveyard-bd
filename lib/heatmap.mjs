// Counting and filtering behind the archive's sector × cause heatmap. Pure functions, so it runs in the browser
// and under `node --test`.

/**
 * @typedef {'primary' | 'major' | 'contributing'} Weight
 * @typedef {{ category: string, weight: Weight | null }} Cause
 * @typedef {{ slug: string, atAGlance: { sector?: string | null, city?: string | null, shutDownYear?: number | null }, causes: Cause[] }} ArchiveCase
 * @typedef {{ rows: string[], columns: string[], cells: Record<string, Record<string, string[]>>, max: number, caseCount: number }} Grid
 *   `cells[sector][cause]` holds the slugs of the matching cases; pairs with no case are left out.
 */

/**
 * How much a cause mattered. There is no field for it: editors write it at the start of the summary,
 * e.g. "Dominant rivals (major). …" or "Team dispute (primary, reported). …". null when it isn't stated.
 * @param {string} [summary]
 * @returns {Weight | null}
 */
export function causeWeight(summary = '') {
  const m = /\((primary|major|contributing)\b[^)]*\)/i.exec(summary);
  return m ? /** @type {Weight} */ (m[1].toLowerCase()) : null;
}

const countsIn = (cause, primaryOnly) => !primaryOnly || cause.weight === 'primary';

/** True when the case says which of its causes was primary. */
export const isRanked = (c) => c.causes.some((x) => x.weight === 'primary');

/**
 * @param {ArchiveCase[]} cases Published cases.
 * @param {{ primaryOnly?: boolean }} [options]
 * @returns {Grid}
 */
export function buildGrid(cases, { primaryOnly = false } = {}) {
  const cells = {};
  const rowTotals = new Map();
  const columnTotals = new Map();
  const add = (totals, key) => totals.set(key, (totals.get(key) ?? 0) + 1);
  let caseCount = 0;
  let max = 0;

  for (const c of cases) {
    const sector = c.atAGlance?.sector;
    if (!sector) continue;
    // A Set, so a case listing the same cause twice still counts once.
    const causes = new Set(c.causes.filter((x) => countsIn(x, primaryOnly)).map((x) => x.category));
    if (!causes.size) continue;
    caseCount += 1;
    cells[sector] ??= {};
    for (const cause of causes) {
      const slugs = (cells[sector][cause] ??= []);
      slugs.push(c.slug);
      max = Math.max(max, slugs.length);
      add(rowTotals, sector);
      add(columnTotals, cause);
    }
  }

  const byTotal = (totals) => [...totals.keys()].sort((a, b) => totals.get(b) - totals.get(a) || a.localeCompare(b));
  return { rows: byTotal(rowTotals), columns: byTotal(columnTotals), cells, max, caseCount };
}

/** Colour step from 1 to 5. Small archives get one step per case, so 1 always looks different from 2. */
export const shade = (count, max) => (max <= 5 ? count : Math.ceil((count / max) * 5));

/**
 * Applies the archive filters. Text search runs on the server, so it arrives as the list of matching slugs.
 * @template {ArchiveCase} T
 * @param {T[]} cases
 * @param {{ sector?: string, cause?: string, weight?: string, city?: string, year?: string }} filters
 * @param {string[] | null} [searchSlugs]
 * @param {{ ranked?: boolean }} [options] `ranked`: list the cases in the order of `searchSlugs`, not of `cases`.
 * @returns {T[]}
 */
export function filterCases(cases, { sector, cause, weight, city, year }, searchSlugs = null, { ranked = false } = {}) {
  const found = searchSlugs && new Set(searchSlugs);
  const matches = cases.filter((c) => {
    const g = c.atAGlance ?? {};
    return (
      (!found || found.has(c.slug)) &&
      (!sector || g.sector === sector) &&
      (!city || g.city === city) &&
      (!year || String(g.shutDownYear) === year) &&
      (!cause || c.causes.some((x) => x.category === cause && countsIn(x, weight === 'primary')))
    );
  });
  return ranked && searchSlugs ? matches.sort((a, b) => searchSlugs.indexOf(a.slug) - searchSlugs.indexOf(b.slug)) : matches;
}
