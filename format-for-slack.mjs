#!/usr/bin/env node
/**
 * format-for-slack.mjs
 * Formats a story JSON object for posting to Slack.
 *
 * Usage: echo '<json>' | node format-for-slack.mjs
 * Output: Slack-formatted story text
 */

import { fileURLToPath } from 'node:url';
import { STORY_FIELDS, validateStory } from './story-schema.mjs';

export function formatForSlack({ title, story, emoji }) {
  const paragraphs = story.split('\n\n').map(p => p.trim()).filter(Boolean);

  return [
    `${emoji} *${title}* ${emoji}`,
    '',
    ...paragraphs,
    '',
    `_✨ A story by Jarvis, for Aurora ✨_`,
  ].join('\n');
}

function main() {
  let raw = '';
  process.stdin.on('data', chunk => raw += chunk);
  process.stdin.on('end', () => {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.error('Invalid story JSON:', e.message);
      process.exit(1);
    }
    // imagePrompt is only needed for the cover, not for the Slack text.
    const problems = validateStory(parsed).filter(p => !p.startsWith('"imagePrompt"'));
    if (problems.length > 0) {
      console.error(`Invalid story (${STORY_FIELDS.join(', ')}): ${problems.join('; ')}`);
      process.exit(1);
    }
    console.log(formatForSlack(parsed));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
