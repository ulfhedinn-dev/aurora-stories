import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { formatForSlack } from '../format-for-slack.mjs';

const SCRIPT = fileURLToPath(new URL('../format-for-slack.mjs', import.meta.url));
const story = {
  title: 'The Brave Dragon',
  story: 'Once upon a time there was a dragon.\n\nHe was afraid of fire.\n\nThen he was not.',
  emoji: '🐉✨',
  imagePrompt: 'A kawaii dragon',
};

const run = (input) => spawnSync(process.execPath, [SCRIPT], { input, encoding: 'utf8' });

test('formats title, paragraphs and signature', () => {
  assert.equal(formatForSlack(story), [
    '🐉✨ *The Brave Dragon* 🐉✨',
    '',
    'Once upon a time there was a dragon.',
    'He was afraid of fire.',
    'Then he was not.',
    '',
    '_✨ A story by Jarvis, for Aurora ✨_',
  ].join('\n'));
});

test('trims paragraphs and drops empty ones', () => {
  const out = formatForSlack({ ...story, story: '  One.  \n\n\n\n   \n\n Two. ' });
  assert.deepEqual(out.split('\n').slice(2, -2), ['One.', 'Two.']);
});

test('a single-paragraph story works', () => {
  const out = formatForSlack({ ...story, story: 'Only one.' });
  assert.deepEqual(out.split('\n').slice(2, -2), ['Only one.']);
});

test('CLI: reads JSON on stdin and prints the Slack text', () => {
  const r = run(JSON.stringify(story));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, formatForSlack(story) + '\n');
});

test('CLI: imagePrompt is not required for formatting', () => {
  const { imagePrompt: _omitted, ...noPrompt } = story;
  assert.equal(run(JSON.stringify(noPrompt)).status, 0);
});

test('CLI: invalid JSON exits 1 with a message', () => {
  const r = run('not json');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Invalid story JSON/);
});

test('CLI: missing story text exits 1 instead of throwing a TypeError', () => {
  const r = run(JSON.stringify({ title: 'T', emoji: '✨' }));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /"story" must be a non-empty string/);
  assert.doesNotMatch(r.stderr, /TypeError/);
});

test('CLI: still prints when the script is run through a symlink (e.g. a symlinked skills dir)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aurora-link-'));
  try {
    const link = join(dir, 'skill');
    symlinkSync(fileURLToPath(new URL('..', import.meta.url)), link);
    const r = spawnSync(process.execPath, [join(link, 'format-for-slack.mjs')], { input: JSON.stringify(story), encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, formatForSlack(story) + '\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
