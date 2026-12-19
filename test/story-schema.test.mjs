import { test } from 'node:test';
import assert from 'node:assert/strict';

import { validateStory, STORY_FIELDS } from '../story-schema.mjs';

const valid = { title: 'The Brave Dragon', story: 'Once upon a time.\n\nThe end.', emoji: '🐉✨', imagePrompt: 'A kawaii dragon' };

test('a complete story has no problems', () => {
  assert.deepEqual(validateStory(valid), []);
});

test('extra fields are tolerated', () => {
  assert.deepEqual(validateStory({ ...valid, extra: 1 }), []);
});

test('each required field is checked', () => {
  for (const field of STORY_FIELDS) {
    const { [field]: _omitted, ...rest } = valid;
    assert.deepEqual(validateStory(rest), [`"${field}" must be a non-empty string`], field);
  }
});

test('empty, blank and non-string values are rejected', () => {
  for (const bad of ['', '   ', 5, null, undefined, ['a'], { a: 1 }]) {
    assert.equal(validateStory({ ...valid, title: bad }).length, 1, String(bad));
  }
});

test('all problems are reported together', () => {
  assert.equal(validateStory({}).length, STORY_FIELDS.length);
});

test('non-objects are rejected', () => {
  for (const bad of [null, undefined, 'story', 42, [valid]]) {
    assert.deepEqual(validateStory(bad), ['story must be a JSON object'], String(bad));
  }
});

test('a narrower required list ignores the other fields', () => {
  const { imagePrompt: _omitted, ...noPrompt } = valid;
  assert.deepEqual(validateStory(noPrompt, ['title', 'story', 'emoji']), []);
  assert.equal(validateStory(noPrompt).length, 1);
});
