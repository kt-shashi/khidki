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
    const highlights = readHighlights(htmlToBlocks(POSTING));
    expect(highlights.duties).toEqual([
      'Design services that ship anvils on time',
      'Review code from the team',
    ]);
    expect(highlights.requirements).toEqual(['5+ years of backend experience']);
    expect(highlights.summary).toBeNull();
  });

  it('never keeps a line with contact details', () => {
    expect(JSON.stringify(readHighlights(htmlToBlocks(POSTING)))).not.toContain('priya');
  });

  it('stays inside its limits, however long the posting is', () => {
    const items = Array.from({ length: 30 }, () => `<li>${'word '.repeat(100)}</li>`).join('');
    const { duties } = readHighlights(htmlToBlocks(`<h2>Responsibilities</h2><ul>${items}</ul>`));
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
