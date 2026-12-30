import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** These topics describe features that earlier versions of the app don't have. */
const topics = ['ask-intake-ai', 'import-recipe-link', 'intake-ai-data', 'intake-ai-field', 'intake-ai-memory', 'intake-ai-messages'];

describe('help topics about version 2.9', () => {
  it.each(topics)('%s says the version in its first sentence', (id) => {
    const short = (lang: string) => readFileSync(`content/help/${id}/${lang}.md`, 'utf8').match(/^short: "(.*)"$/m)?.[1];
    expect(short('de')).toMatch(/^Ab Version 2\.9: /);
    expect(short('en')).toMatch(/^From version 2\.9: /);
  });
});
