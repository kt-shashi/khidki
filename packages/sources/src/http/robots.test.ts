import { describe, expect, it } from 'vitest';
import { parseRobots } from './robots.ts';

describe('parseRobots', () => {
  it('obeys the general group, and lets the longest rule win', () => {
    const rules = parseRobots('User-agent: *\nDisallow: /jobs\nAllow: /jobs/api\nDisallow: /*?q=', 'bot');
    expect(rules.allows('/jobs/1')).toBe(false);
    expect(rules.allows('/jobs/api?page=2')).toBe(true);
    expect(rules.allows('/search?q=x')).toBe(false);
    expect(rules.allows('/about')).toBe(true);
  });

  it('is shut out when only another crawler is welcome', () => {
    const text = 'User-agent: LinkedInBot\nAllow: /v1/\n\nUser-agent: *\nDisallow: /';
    expect(parseRobots(text, 'job-indexer').allows('/v1/companies')).toBe(false);
    expect(parseRobots(text, 'LinkedInBot').allows('/v1/companies')).toBe(true);
  });

  it('prefers a group that names the crawler', () => {
    const text = 'User-agent: *\nDisallow: /\nUser-agent: job-indexer\nDisallow:';
    expect(parseRobots(text, 'Job-Indexer').allows('/anything')).toBe(true);
  });

  it('reads crawl delays, indented lines, comments and end anchors', () => {
    const text = '   User-agent: a\n   User-agent: *\n   Crawl-delay: 1.5 # please\n   Disallow: /*.xml$';
    const rules = parseRobots(text, 'bot');
    expect(rules.crawlDelay).toBe(1.5);
    expect(rules.allows('/feed.xml')).toBe(false);
    expect(rules.allows('/feed.xml?x=1')).toBe(true);
  });

  it('allows everything when there are no rules', () => {
    expect(parseRobots('', 'bot').allows('/')).toBe(true);
    expect(parseRobots('User-agent: *\nDisallow:', 'bot').allows('/')).toBe(true);
  });
});
