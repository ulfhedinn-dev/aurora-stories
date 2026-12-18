// generate-story.mjs against a stubbed Anthropic API (test/helpers/stub-fetch.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../generate-story.mjs', import.meta.url));
const STUB = fileURLToPath(new URL('./helpers/stub-fetch.mjs', import.meta.url));

const story = { title: 'The Brave Dragon', story: 'Once.\n\nTwice.', emoji: '🐉', imagePrompt: 'A kawaii dragon' };

function run(args, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'aurora-'));
  const capture = join(dir, 'request.json');
  const r = spawnSync(process.execPath, ['--import', STUB, SCRIPT, ...args], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, ANTHROPIC_API_KEY: 'test-key', FAKE_CAPTURE: capture, ...env },
  });
  let request = null;
  try { request = JSON.parse(readFileSync(capture, 'utf8')); } catch { /* no request made */ }
  rmSync(dir, { recursive: true, force: true });
  return { ...r, request };
}

test('prints the story JSON and sends the theme to Claude', () => {
  const r = run(['a dragon afraid of fire'], { FAKE_TEXT: JSON.stringify(story) });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), story);
  assert.equal(r.request.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(r.request.headers['x-api-key'], 'test-key');
  assert.equal(r.request.headers['anthropic-version'], '2023-06-01');
  assert.match(r.request.body.messages[0].content, /a dragon afraid of fire/);
});

test('strips markdown code fences around the JSON', () => {
  const r = run(['x'], { FAKE_TEXT: '```json\n' + JSON.stringify(story) + '\n```' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), story);
});

test('output is a single line so shells can capture it with $(...)', () => {
  const r = run(['x'], { FAKE_TEXT: JSON.stringify(story, null, 2) });
  assert.equal(r.stdout.trim().split('\n').length, 1);
});

test('no theme: usage error, no request', () => {
  const r = run([]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Usage/);
  assert.equal(r.request, null);
});

test('no API key: error, no request', () => {
  const r = run(['x'], { ANTHROPIC_API_KEY: '' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /ANTHROPIC_API_KEY not set/);
  assert.equal(r.request, null);
});

test('API error exits 1', () => {
  const r = run(['x'], { FAKE_STATUS: '529', FAKE_TEXT: 'overloaded' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Anthropic API error: overloaded/);
});

test('non-JSON model output exits 1 and shows the raw text', () => {
  const r = run(['x'], { FAKE_TEXT: 'Sure! Here is a story...' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Failed to parse story JSON/);
  assert.match(r.stderr, /Sure! Here is a story/);
});

test('JSON that is not a complete story exits 1 before anything is printed', () => {
  const r = run(['x'], { FAKE_TEXT: JSON.stringify({ title: 'Only a title' }) });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /"story" must be a non-empty string/);
  assert.equal(r.stdout, '');
});
