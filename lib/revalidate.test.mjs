import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { revalidateRiskChecker } from './revalidate.mjs';

let paths;
const post = (body) =>
  revalidateRiskChecker(new Request('http://localhost/api/revalidate-risk-checker', { method: 'POST', body }), (p) => paths.push(p));

beforeEach(() => {
  paths = [];
  process.env.REVALIDATE_SECRET = 'right';
});
afterEach(() => {
  delete process.env.REVALIDATE_SECRET;
});

test('rejects a missing or wrong secret and refreshes nothing', async () => {
  for (const body of [undefined, 'not json', '{}', 'null', '{"secret":"wrong"}', '{"secret":"wrong-length"}', '{"secret":["right"]}']) {
    const res = await post(body);
    assert.equal(res.status, 401, String(body));
  }
  assert.deepEqual(paths, []);
});

test('rejects everything when the secret is not configured', async () => {
  delete process.env.REVALIDATE_SECRET;
  assert.equal((await post('{"secret":""}')).status, 401);
  assert.equal((await post('{"secret":"undefined"}')).status, 401);
  assert.deepEqual(paths, []);
});

test('refreshes /risk-checker with the right secret', async () => {
  const res = await post('{"secret":"right"}');
  assert.equal(res.status, 200);
  assert.deepEqual(paths, ['/risk-checker']);
});
