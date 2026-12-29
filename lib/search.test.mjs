import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterCases } from './heatmap.mjs';
import { allowedTypos, capQuery, closeMatches, matchCases, normalise, typoDistance } from './search.mjs';

const make = (slug, name, sector, causes = []) => ({ slug, name, atAGlance: { sector }, causes: causes.map((category) => ({ category, weight: null })) });
// Real names, sectors and causes from the archive, in its order (newest first).
const cases = [
  make('obhai-bike', 'Obhai Bike (motorcycle ride-sharing), including Obon (women-only rides)', 'Mobility', ['Other', 'Market timing', 'Competition']),
  make('deligram', 'Deligram (Deligram Technology Limited)', 'eCommerce', ['Unit economics / cash burn', 'Ran out of funding']),
  make('joldi', 'Joldi (Joldi Logistics)', 'Logistics', ['Ran out of funding', 'Competition']),
  make('hungrynaki', 'HungryNaki (হাংরিনাকি; hungrynaki.com)', 'Food Delivery', ['Competition', 'Other']),
  make('e-orange', 'E-orange (ই-অরেঞ্জ; eorange.shop)', 'eCommerce', ['Legal']),
  make('alesha-mart', 'Alesha Mart (আলেশা মার্ট; Alesha Mart Limited)', 'eCommerce', ['Legal', 'Operations / logistics']),
  make('pipilika', 'Pipilika (পিপীলিকা)', 'Internet search', ['No business model']),
];
const find = (q) => closeMatches(cases, q);

test('normalises case, width, spaces and punctuation, and keeps Bangla vowel signs', () => {
  assert.equal(normalise('  Ｈungry   NAKI!! '), 'hungry naki');
  assert.equal(normalise('E-orange (eorange.shop)'), 'e orange eorange shop');
  assert.equal(normalise('পিপীলিকা।'), 'পিপীলিকা');
  assert.notEqual(normalise('কি'), normalise('ক'));
  assert.equal(normalise(undefined), '');
});

test('counts typos, with a swap of neighbours as one', () => {
  assert.equal(typoDistance('deligram', 'deligram'), 0);
  assert.equal(typoDistance('delligram', 'deligram'), 1);
  assert.equal(typoDistance('delgiram', 'deligram'), 1);
  assert.equal(typoDistance('', 'abc'), 3);
  assert.equal(typoDistance('abc', ''), 3);
  assert.deepEqual([1, 3, 4, 7, 8, 20].map(allowedTypos), [0, 0, 1, 1, 2, 2]);
});

test('finds companies despite typos and spacing', () => {
  for (const q of ['deligram', 'delligram', 'delgiram', 'DELLIGRAM!']) assert.deepEqual(find(q), ['deligram'], q);
  for (const q of ['hungrynaki', 'hungry naki', 'hungrynaka', 'hungri naki']) assert.deepEqual(find(q), ['hungrynaki'], q);
  assert.deepEqual(find('pipilka'), ['pipilika']);
  assert.deepEqual(find('পিপিলিকা'), ['pipilika']);
  assert.deepEqual(find('eornge'), ['e-orange']);
});

test('finds nothing when nothing is close', () => {
  for (const q of ['zzzzqqq', '', '   ', '!!!', 'delxxgrxm']) assert.deepEqual(find(q), [], q);
});

test('short queries and short words get no typos', () => {
  for (const q of ['de', 'of', 'e', 'ran']) assert.deepEqual(find(q), [], q);
  assert.deepEqual(find('ran out of fundng'), ['deligram', 'joldi']);
  assert.deepEqual(find('rn out of funding'), []);
});

test('every word of a longer query must match', () => {
  assert.deepEqual(find('alesha mrat'), ['alesha-mart']);
  assert.deepEqual(find('alesha pizza'), []);
  assert.deepEqual(find('deligrm ecomerce'), ['deligram']);
});

test('ranks names above sectors and causes, closest first', () => {
  // "Joldi Logistics" is a name; Alesha Mart only has a logistics cause.
  assert.deepEqual(find('logistcs'), ['joldi', 'alesha-mart']);
  const two = [make('b', 'Shohozz', 'Media'), make('a', 'Shohoz', 'Media')];
  assert.deepEqual(closeMatches(two, 'shohoz'), ['a', 'b']);
});

test('ignores the catch-all "Other", and uses the page’s own names for sectors and causes', () => {
  assert.deepEqual(find('other'), []);
  const label = (group, value) => (group === 'sectors' && value === 'Mobility' ? 'মোবিলিটি' : value);
  assert.deepEqual(closeMatches(cases, 'মোবিলিট', label), ['obhai-bike']);
});

test('exact results are returned untouched, and close ones only when there are none', () => {
  assert.deepEqual(matchCases(cases, 'delligram', ['pipilika', 'joldi']), { slugs: ['pipilika', 'joldi'], close: false });
  assert.deepEqual(matchCases(cases, 'আলেশা', ['alesha-mart']), { slugs: ['alesha-mart'], close: false });
  assert.deepEqual(matchCases(cases, 'delligram', []), { slugs: ['deligram'], close: true });
  assert.deepEqual(matchCases(cases, 'zzzzqqq', []), { slugs: [], close: false });
});

test('the other filters still apply, and keep the ranking', () => {
  const { slugs } = matchCases(cases, 'delligram', []);
  assert.deepEqual(filterCases(cases, { sector: 'Media' }, slugs), []);
  assert.equal(filterCases(cases, { sector: 'eCommerce' }, slugs).length, 1);
  assert.equal(filterCases(cases, {}, null).length, cases.length); // empty query: all cases
  const reversed = ['pipilika', 'deligram'];
  assert.deepEqual(filterCases(cases, {}, reversed).map((c) => c.slug), ['deligram', 'pipilika']);
  assert.deepEqual(filterCases(cases, {}, reversed, { ranked: true }).map((c) => c.slug), reversed);
});

test('only the first 100 characters are matched, never half a character', () => {
  assert.equal(capQuery('a'.repeat(300)).length, 100);
  assert.equal([...capQuery('😀'.repeat(150))].length, 100);
  assert.deepEqual(find(`deligram${' '.repeat(100)}zzzz`), ['deligram']);
});
