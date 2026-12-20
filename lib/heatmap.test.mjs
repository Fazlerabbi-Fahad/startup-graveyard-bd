import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGrid, causeWeight, filterCases, isRanked, shade } from './heatmap.mjs';

const make = (slug, sector, causes, extra = {}) => ({
  slug,
  atAGlance: { sector, ...extra },
  causes: causes.map(([category, weight = null]) => ({ category, weight })),
});
const cases = [
  make('a', 'Fintech', [['Funding', 'primary'], ['Legal', 'major']], { city: 'Dhaka', shutDownYear: 2020 }),
  make('b', 'Fintech', [['Funding'], ['Funding'], ['Competition']], { city: 'Sylhet', shutDownYear: 2021 }),
  make('c', 'Media', [['Funding', 'contributing'], ['Legal', 'primary']], { city: 'Dhaka', shutDownYear: 2021 }),
  make('d', null, [['Funding']]),
  make('e', 'Media', []),
];

test('reads the weight editors write in the summary, and nothing else', () => {
  assert.equal(causeWeight('Dominant rivals (major). Only Pathao…'), 'major');
  assert.equal(causeWeight('Team dispute (primary, reported). …'), 'primary');
  assert.equal(causeWeight('Thin runway (Contributing). …'), 'contributing');
  assert.equal(causeWeight('Crowded market (inferred, not reported). A major rival…'), null);
  assert.equal(causeWeight('The primary reason was cost.'), null);
  assert.equal(causeWeight(undefined), null);
});

test('counts each case once per cell, sorts by total and drops empty columns', () => {
  const g = buildGrid(cases);
  assert.deepEqual(g.cells, {
    Fintech: { Funding: ['a', 'b'], Legal: ['a'], Competition: ['b'] },
    Media: { Funding: ['c'], Legal: ['c'] },
  });
  assert.deepEqual(g.rows, ['Fintech', 'Media']);
  assert.deepEqual(g.columns, ['Funding', 'Legal', 'Competition']);
  assert.equal(g.max, 2);
  assert.equal(g.caseCount, 3);
});

test('primary only uses causes marked primary', () => {
  const g = buildGrid(cases, { primaryOnly: true });
  assert.deepEqual(g.cells, { Fintech: { Funding: ['a'] }, Media: { Legal: ['c'] } });
  assert.equal(g.caseCount, 2);
  assert.equal(cases.filter(isRanked).length, 2);
});

test('filtering by a cell returns exactly the cases in that cell', () => {
  for (const primaryOnly of [false, true]) {
    const g = buildGrid(cases, { primaryOnly });
    for (const sector of g.rows) {
      for (const [cause, slugs] of Object.entries(g.cells[sector])) {
        const found = filterCases(cases, { sector, cause, weight: primaryOnly ? 'primary' : undefined });
        assert.deepEqual(found.map((c) => c.slug), slugs);
      }
    }
  }
});

test('city, year and search narrow the list too', () => {
  const slugs = (f, s) => filterCases(cases, f, s).map((c) => c.slug);
  assert.deepEqual(slugs({ city: 'Dhaka' }), ['a', 'c']);
  assert.deepEqual(slugs({ year: '2021' }), ['b', 'c']);
  assert.deepEqual(slugs({ sector: 'Fintech' }, ['b', 'c']), ['b']);
  assert.deepEqual(slugs({}, []), []);
  assert.equal(slugs({}).length, cases.length);
});

test('colour steps stay within 1 to 5', () => {
  assert.deepEqual([1, 2, 3].map((n) => shade(n, 3)), [1, 2, 3]);
  assert.deepEqual([1, 10, 20].map((n) => shade(n, 20)), [1, 3, 5]);
});

test('an empty archive gives an empty grid', () => {
  assert.deepEqual(buildGrid([]), { rows: [], columns: [], cells: {}, max: 0, caseCount: 0 });
});
