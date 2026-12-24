import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicNotes } from './publicNotes.mjs';

test('drops a to-do sentence and keeps the rest of the line', () => {
  assert.equal(
    publicNotes('**Legal care.** No allegations. No images of people. Consider asking the founder for comment before publishing.'),
    '**Legal care.** No allegations. No images of people.',
  );
});

test('keeps the fact in a sentence that ends in a to-do', () => {
  assert.equal(
    publicNotes('- **Current business.** It continues. This covers only the ride service; recheck the activity before publishing.'),
    '- **Current business.** It continues. This covers only the ride service.',
  );
  assert.equal(
    publicNotes('- These statements conflict and should be verified before publishing; the case study does not state that any case exists.'),
    '- The case study does not state that any case exists.',
  );
});

test('drops whole to-do lines without leaving gaps', () => {
  assert.equal(publicNotes('A.\n\n**Suggested before publishing:** ask for comment.\n\nB.'), 'A.\n\nB.');
  assert.equal(publicNotes('**Recommendation.** This is the thinnest entry. Hold it.\n\nB.'), 'B.');
});

test('leaves ordinary notes and links untouched', () => {
  const notes = 'Desk research only.\n\n- **Usage.** None found ([TBS](https://example.com/a.b)).\n- **Date.** 2021.';
  assert.equal(publicNotes(notes), notes);
  assert.equal(publicNotes(undefined), '');
});
