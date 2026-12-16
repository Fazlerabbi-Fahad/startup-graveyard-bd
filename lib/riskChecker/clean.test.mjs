import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanRiskData } from './clean.mjs';
import { EXAMPLES, INPUT_ORDER, keepKnownAnswers, matchCases, validateRiskData } from './match.mjs';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/risk-tags.json', import.meta.url), 'utf8'));
const advanceEcom = EXAMPLES.find((e) => e.id === 'advance-ecom').answers;

test('valid data gives the same matches as before', () => {
  const { data, problems } = cleanRiskData(fixture);
  assert.deepEqual(problems, []);
  const slim = (r) => r.ranked.map((m) => [m.case.slug, m.match]);
  for (const ex of EXAMPLES) assert.deepEqual(slim(matchCases(ex.answers, data)), slim(matchCases(ex.answers, fixture)));
});

test('invalid entries are reported and left out; the rest stays', () => {
  const bad = structuredClone(fixture);
  bad.cases[0].tags.industry.push('spaceships');
  bad.cases[0].risks.push({ text: 'x', theme: 'nope' });
  bad.cases[1].mainSource = { title: '', url: 'javascript:alert(1)' };
  bad.cases.push({ ...bad.cases[2] }, null);
  bad.themes.broken = { label: 'No question' };
  bad.dependencyToTheme.ghost = 'funding';
  const { data, problems } = cleanRiskData(bad);
  assert.ok(problems.length >= 6);
  assert.deepEqual(validateRiskData(data), []);
  assert.equal(data.cases.length, fixture.cases.length - 1);
  assert.deepEqual(data.cases[0].risks, fixture.cases[0].risks);
});

test('missing or empty data never crashes the page', () => {
  for (const raw of [null, undefined, {}, [], { inputs: {}, themes: {}, dependencyToTheme: {}, cases: [] }]) {
    const { data } = cleanRiskData(raw);
    assert.deepEqual(Object.keys(data.inputs), INPUT_ORDER);
    assert.equal(matchCases(advanceEcom, data).shown.length, 0);
  }
});

test('a case with no tags left never matches and breaks nothing', () => {
  const edited = structuredClone(fixture);
  edited.cases.find((c) => c.slug === 'alesha-mart').tags = {};
  const r = matchCases(advanceEcom, cleanRiskData(edited).data);
  assert.ok(!r.shown.some((m) => m.case.slug === 'alesha-mart'));
  assert.equal(r.shown[0].case.name, 'Qcoom');
});

test('the question order set in the admin is kept', () => {
  const { industry, ...rest } = fixture.inputs;
  const { data } = cleanRiskData({ ...fixture, inputs: { ...rest, industry } });
  assert.equal(Object.keys(data.inputs).at(-1), 'industry');
});

test('example answers drop options that no longer exist', () => {
  const edited = structuredClone(fixture);
  delete edited.inputs.dependencies.options.advance;
  delete edited.inputs.model.options.ownretail;
  const answers = keepKnownAnswers(advanceEcom, cleanRiskData(edited).data);
  assert.deepEqual(answers.dependencies, ['delivery']);
  assert.equal('model' in answers, false);
});
