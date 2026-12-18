/**
 * story-schema.mjs
 * The shape generate-story.mjs produces and format-for-slack.mjs / generate-cover.mjs consume:
 * { title, story, emoji, imagePrompt }, all non-empty strings.
 */

export const STORY_FIELDS = ['title', 'story', 'emoji', 'imagePrompt'];

/** Returns a list of problems; empty means the story is valid. */
export function validateStory(story) {
  if (story === null || typeof story !== 'object' || Array.isArray(story)) {
    return ['story must be a JSON object'];
  }
  const problems = [];
  for (const field of STORY_FIELDS) {
    if (typeof story[field] !== 'string' || story[field].trim() === '') {
      problems.push(`"${field}" must be a non-empty string`);
    }
  }
  return problems;
}
