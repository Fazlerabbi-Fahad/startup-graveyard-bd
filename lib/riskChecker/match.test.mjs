// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXAMPLES, filterPublished, matchCases, parseAnswers, serializeAnswers, validateRiskData } from './match.mjs';

const raw = JSON.parse(readFileSync(new URL('../../data/risk-tags.json', import.meta.url), 'utf8'));
// Every case in the file counts as published here, except where a test says otherwise.
const data = filterPublished(raw, raw.cases.map((c) => c.slug));
const example = (id) => EXAMPLES.find((e) => e.id === id).answers;
const names = (result) => result.shown.map((r) => r.case.name);
const themeCount = (result, theme) => result.themeGroups.find((g) => g.theme === theme)?.count;

test('risk-tags.json passes validation', () => {
  assert.deepEqual(validateRiskData(raw), []);
});

test('validation catches bad tags and unknown themes', () => {
  const bad = structuredClone(raw);
  bad.cases[0].tags.industry.push('spaceships');
  bad.cases[1].risks[0].theme = 'nope';
  const problems = validateRiskData(bad);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /"spaceships" is not a valid option/);
  assert.match(problems[1], /theme "nope" does not exist/);
});

test('1. Advance-payment e-commerce', () => {
  const r = matchCases(example('advance-ecom'), data);
  assert.deepEqual(names(r), ['Alesha Mart', 'Qcoom', 'Aladiner Prodip', 'E-orange', 'Dhamaka Shopping']);
  assert.deepEqual(
    r.shown.map((s) => s.percent),
    [100, 100, 88, 88, 88],
  );
  assert.equal(r.strong, 5);
  assert.equal(r.partial, 1);
  assert.equal(r.thin, false);
  assert.equal(themeCount(r, 'advance'), 4);
  assert.equal(themeCount(r, 'regulation'), 4);
  assert.equal(themeCount(r, 'discount'), 3);
  assert.ok(r.themeGroups.every((g) => g.kind !== 'matched' || g.of === 5));
});

test('2. Women-only ride app', () => {
  const r = matchCases(example('women-ride'), data);
  assert.deepEqual(names(r).slice(0, 3), ['Obhai Bike', 'Shohoz Ride, Food and Truck', 'Lily']);
  for (const s of r.shown.slice(0, 3)) assert.equal(s.percent, 91);
  assert.equal(r.thin, false);
});

test('3. SaaS for small shops is thin', () => {
  const r = matchCases(example('saas-shops'), data);
  assert.equal(r.thin, true);
  assert.equal(r.shown.length, 3);
  assert.ok(r.shown.every((s) => s.label === 'weak'));
  assert.equal(r.shown[0].case.name, 'Joldi');
  assert.equal(r.shown[0].percent, 32);
  const themes = r.themeGroups.map((g) => g.theme);
  assert.ok(themes.includes('funding'));
  assert.ok(themes.includes('competition'));
});

test('4. No answers: nothing shown, not thin', () => {
  for (const answers of [{}, { industry: [], model: [] }]) {
    const r = matchCases(answers, data);
    assert.equal(r.answered, false);
    assert.equal(r.shown.length, 0);
    assert.equal(r.thin, false);
    assert.equal(r.themeGroups.length, 0);
  }
});

test('5. A case not in the Published list never appears', () => {
  const published = filterPublished(
    raw,
    raw.cases.map((c) => c.slug).filter((s) => s !== 'alesha-mart'),
  );
  const r = matchCases(example('advance-ecom'), published);
  assert.equal(r.total, raw.cases.length - 1);
  assert.ok(!r.ranked.some((m) => m.case.slug === 'alesha-mart'));
  assert.ok(!r.themeGroups.some((g) => g.risks.some((x) => x.slug === 'alesha-mart')));
  assert.equal(r.shown[0].case.name, 'Qcoom');
});

test('dependency themes and the 7-question cap', () => {
  const r = matchCases(example('music-app'), data);
  assert.ok(r.questions.length <= 7);
  // "platform" and "funding" are listed dependencies, so their themes must be present one way or another.
  for (const theme of ['platform', 'funding']) assert.ok(r.themeGroups.some((g) => g.theme === theme));
});

test('answers survive the URL round trip; unknown values are dropped', () => {
  const answers = example('advance-ecom');
  const qs = serializeAnswers(answers);
  assert.equal(qs, 'industry=ecom&model=ownretail&customer=urban&revenue=margin&acquisition=discounts&dependencies=advance,delivery');
  assert.deepEqual(parseAnswers(`?${qs}`, data), answers);
  assert.deepEqual(parseAnswers('?industry=ecom,bogus&color=red', data), { industry: ['ecom'] });
});
