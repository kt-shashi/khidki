import { describe, expect, it } from 'vitest';
import { htmlToBlocks } from '../text/html.ts';
import { clip, readHighlights } from './highlights.ts';

const POSTING = `
  <p><strong>About Acme</strong></p>
  <p>Acme is the largest maker of anvils in the country, trusted by thousands of blacksmiths since 1950.</p>
  <h3>What you'll do</h3>
  <ul><li>Design services that ship anvils on time</li><li><p>Review code from the team</p></li></ul>
  <p><b>Requirements:</b></p>
  <ul><li>5+ years of backend experience</li><li>Send your CV to priya@acme.example today</li></ul>
  <h3>Benefits</h3>
  <ul><li>Free anvils for all full-time staff</li></ul>`;

describe('readHighlights', () => {
  it('takes duties and requirements, and leaves company talk and benefits out', () => {
    const highlights = readHighlights(htmlToBlocks(POSTING), 'Acme');
    expect(highlights.duties).toEqual([
      'Design services that ship anvils on time',
      'Review code from the team',
    ]);
    expect(highlights.requirements).toEqual(['5+ years of backend experience']);
    expect(highlights.summary).toBeNull();
  });

  it('never keeps a line with contact details', () => {
    expect(JSON.stringify(readHighlights(htmlToBlocks(POSTING), 'Acme'))).not.toContain('priya');
  });

  it('recognises headings typed as ordinary lines, and prefers words about the role', () => {
    const { summary, duties, requirements } = readHighlights(
      htmlToBlocks(`
        <p>Acme is a leading maker of anvils, trusted by blacksmiths across the whole country since 1950.</p>
        <p>The Role</p>
        <p>You will run the workshop where every anvil is tested before it leaves for its new owner.</p>
        <p>What You'll Do</p><ul><li>Test anvils with a very large hammer</li></ul>
        <p>What We're Looking For</p><ul><li>Two strong arms and steady nerves</li></ul>`),
      'Acme',
    );
    expect(summary).toMatch(/^You will run the workshop/);
    expect(duties).toEqual(['Test anvils with a very large hammer']);
    expect(requirements).toEqual(['Two strong arms and steady nerves']);
  });

  it('falls back on the introduction only when a posting says nothing else', () => {
    const intro =
      'Acme is a leading maker of anvils, trusted by blacksmiths across the whole country since 1950.';
    expect(readHighlights(htmlToBlocks(`<p>${intro}</p>`), 'Acme').summary).toBe(intro);
  });

  it('stays inside its limits, however long the posting is', () => {
    const items = Array.from({ length: 30 }, () => `<li>${'word '.repeat(100)}</li>`).join('');
    const { duties } = readHighlights(htmlToBlocks(`<h2>Responsibilities</h2><ul>${items}</ul>`), 'Acme');
    expect(duties).toHaveLength(4);
    expect(Math.max(...duties.map((point) => point.length))).toBeLessThanOrEqual(181);
  });
});

describe('clip', () => {
  it('ends on a sentence when it can, or on a whole word', () => {
    expect(clip('One short sentence. Another one follows here.', 30)).toBe('One short sentence.');
    expect(clip('several words without any full stop at all', 20)).toBe('several words…');
  });
});
