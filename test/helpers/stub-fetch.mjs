// Preloaded with `node --import` in tests: replaces fetch with a canned response so
// generate-story.mjs never calls the real Anthropic API.
// FAKE_STATUS (default 200) and FAKE_TEXT (the model's text output) control the reply;
// FAKE_CAPTURE, if set, is a file path that receives the request as JSON.
import { writeFileSync } from 'node:fs';

globalThis.fetch = async (url, init) => {
  if (process.env.FAKE_CAPTURE) {
    writeFileSync(process.env.FAKE_CAPTURE, JSON.stringify({ url, headers: init.headers, body: JSON.parse(init.body) }));
  }
  const status = Number(process.env.FAKE_STATUS || 200);
  const text = process.env.FAKE_TEXT ?? '';
  return {
    ok: status < 400,
    status,
    text: async () => text,
    json: async () => ({ content: [{ type: 'text', text }] }),
  };
};
