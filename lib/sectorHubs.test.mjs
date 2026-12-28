import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGrid } from './heatmap.mjs';
import { MIN_HUB_CASES, buildHubs, commonCauses, hubDescription, hubHeading, hubSummary, hubTitle, riskCheckerHref, sectorSlug } from './sectorHubs.mjs';

let id = 0;
const make = (sector, causes = [], { year = null, status = 'published', usd = null, slug = `case-${(id += 1)}` } = {}) => ({
  slug,
  status,
  fundingAmountUSD: usd,
  atAGlance: { sector, shutDownYear: year },
  causes: causes.map((c) => (Array.isArray(c) ? { category: c[0], weight: c[1] } : { category: c, weight: null })),
});
const times = (n, ...args) => Array.from({ length: n }, () => make(...args));
const hubOf = (cases) => buildHubs(cases)[0];

test('a sector gets a hub at the threshold, not below it', () => {
  assert.deepEqual(buildHubs(times(MIN_HUB_CASES - 1, 'Logistics')), []);
  assert.deepEqual(buildHubs(times(MIN_HUB_CASES, 'Logistics')).map((h) => h.slug), ['logistics']);
});

test('the "Other" sector and cases with no sector never get a hub', () => {
  assert.deepEqual(buildHubs([...times(5, 'Other'), ...times(5, null)]), []);
});

test('drafts are not counted and not listed', () => {
  const published = times(MIN_HUB_CASES, 'Travel', ['Legal']);
  const draft = make('Travel', ['Legal', 'Competition'], { status: 'draft' });
  assert.deepEqual(buildHubs([...published.slice(1), draft]), []);
  const hub = hubOf([draft, ...published]);
  assert.equal(hub.total, MIN_HUB_CASES);
  assert.ok(!hub.cases.includes(draft));
  assert.deepEqual(hub.causes.map((c) => [c.category, c.count]), [['Legal', MIN_HUB_CASES]]);
});

test('"Other" comes last under its own label and is never named as a common cause', () => {
  const hub = hubOf([...times(2, 'Mobility', ['Other', 'Legal']), make('Mobility', ['Other', 'Competition'])]);
  assert.deepEqual(hub.causes.map((c) => c.label), ['Legal', 'Competition', 'Other documented causes']);
  assert.equal(hub.causes.at(-1).count, 3);
  assert.deepEqual(commonCauses(hub).map((c) => c.category), ['Legal']);
  assert.doesNotMatch(hubSummary(hub) + hubDescription(hub), /Other/);
});

test('causes overlap: a case counts under each of its causes, once per cause', () => {
  const cases = [
    make('Media', [['Legal', 'major'], ['Legal', 'primary'], 'Competition'], { slug: 'a' }),
    make('Media', ['Legal', 'Competition'], { slug: 'b' }),
    make('Media', [['Legal', 'primary']], { slug: 'c' }),
  ];
  const hub = hubOf(cases);
  assert.deepEqual(hub.causes.map((c) => [c.category, c.count, c.primary]), [['Legal', 3, 2], ['Competition', 2, 0]]);
  assert.deepEqual(hub.causes[0].slugs.toSorted(), ['a', 'b', 'c']);
  assert.equal(hub.ranked, 2);
  // The same numbers as "Where each sector failed" in the archive.
  const row = buildGrid([...cases, make('Fintech', ['Legal'])]).cells.Media;
  for (const c of hub.causes) assert.equal(row[c.category].length, c.count);
});

test('lists the newest shutdown first and unknown years last', () => {
  const hub = hubOf([make('Travel', [], { slug: 'none' }), make('Travel', [], { slug: 'old', year: 2015 }), make('Travel', [], { slug: 'new', year: 2025 }), make('Travel', [], { slug: 'none-2' })]);
  assert.deepEqual(hub.cases.map((c) => c.slug), ['new', 'old', 'none', 'none-2']);
  assert.deepEqual(hub.years, { from: 2015, to: 2025, known: 2 });
});

test('the summary handles missing and identical shutdown years', () => {
  const summary = (...years) => hubSummary(hubOf(years.map((year) => make('Travel', [], { year }))));
  assert.match(summary(2015, 2025, 2020), /run from 2015 to 2025\./);
  assert.match(summary(2015, 2025, null), /run from 2015 to 2025; 1 case has no confirmed shutdown year\./);
  assert.match(summary(2021, 2021, 2021), /All of them record 2021 as the shutdown year\./);
  assert.match(summary(2021, null, null), /The only recorded shutdown year is 2021; 2 cases have no confirmed shutdown year\./);
  assert.match(summary(null, null, null), /None of them has a confirmed shutdown year\./);
});

test('the summary names tied causes together or not at all', () => {
  const summary = (...causes) => hubSummary(hubOf(causes.map((c) => make('Travel', c, { year: 2020 }))));
  assert.match(summary(['A', 'B'], ['A', 'B'], ['A']), /causes are A \(3 of 3\) and B \(2 of 3\)\./);
  const many = ['B', 'C', 'D', 'E'];
  assert.match(summary(['A', ...many], ['A', ...many], ['A']), /cause is A \(3 of 3\)\.$/);
  assert.match(summary(['A', ...many], ['A', ...many], []), /No single cause stands out: 5 named causes each appear in 2 of 3 cases\./);
  assert.match(summary(['A'], ['B'], ['C']), /No named cause appears in more than one case\./);
  assert.match(summary(['Other'], ['Other'], []), /as the shutdown year\.$/);
});

test('funding needs three known figures', () => {
  const funded = (...usd) => hubOf(usd.map((u) => make('Travel', [], { usd: u }))).funding;
  assert.equal(funded(5, 5, null, 0), null);
  assert.deepEqual(funded(5, 10, 20, null), { usd: 35, cases: 3 });
});

test('slugs, headings, titles and risk checker links', () => {
  assert.equal(sectorSlug('eCommerce'), 'ecommerce');
  assert.equal(sectorSlug('Food Delivery'), 'food-delivery');
  const [shop, ride] = buildHubs([...times(4, 'eCommerce'), ...times(3, 'Mobility')]);
  assert.equal(hubHeading(shop), 'Why e-commerce startups die in Bangladesh');
  assert.equal(hubTitle(shop), 'Why E-commerce Startups Fail in Bangladesh: 4 Case Studies');
  assert.equal(hubTitle(ride), 'Why Ride-sharing and Mobility Startups Fail in Bangladesh: 3 Case Studies');
  assert.equal(riskCheckerHref('eCommerce'), '/risk-checker?industry=ecom');
  assert.equal(riskCheckerHref('Travel'), '/risk-checker');
  assert.equal(hubOf(times(3, 'Brand new sector')).name, 'Brand new sector');
});
