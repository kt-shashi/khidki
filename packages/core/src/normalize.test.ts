import { describe, expect, it } from 'vitest';
import type { RawJob } from './job.ts';
import { normalizeJob } from './normalize.ts';

const context = { source: 'greenhouse', board: 'acme' };
const posting: RawJob = {
  externalId: '42',
  title: ' Senior  Backend Engineer ',
  company: 'Acme',
  url: 'https://boards.example/acme/42',
  locations: [{ text: 'Bengaluru, India' }],
  descriptionHtml:
    '<h2>Requirements</h2><ul><li>5+ years of experience in Java</li></ul><p>CTC: 30-40 LPA</p>',
  postedAt: '2026-12-01T10:00:00+05:30',
};

describe('normalizeJob', () => {
  it('fills in everything the posting implies', () => {
    const result = normalizeJob(posting, context);
    expect(result).toMatchObject({
      ok: true,
      job: {
        title: 'Senior Backend Engineer',
        scope: 'india',
        workMode: 'onsite',
        cities: ['bengaluru'],
        category: 'engineering',
        level: 'senior',
        minYears: 5,
        skills: ['Java'],
        salary: { min: 3_000_000, max: 4_000_000, currency: 'INR', period: 'year' },
        applyUrl: posting.url,
        postedAt: '2026-12-01T04:30:00.000Z',
      },
    });
  });

  it('says why a posting was left out', () => {
    expect(normalizeJob({ ...posting, locations: [{ text: 'Berlin, Germany' }] }, context)).toEqual({
      ok: false,
      reason: 'outside-india',
    });
    expect(normalizeJob({ ...posting, url: 'javascript:alert(1)' }, context)).toMatchObject({
      ok: false,
      reason: 'invalid',
    });
  });

  it.each([
    'Join our Talent Community',
    'General Application',
    "Don't see what you're looking for?",
    'Account Executive (Future Opportunities)',
    '12.Employee Referral - For Internal Use Only',
  ])('leaves out "%s", which has no vacancy behind it', (title) => {
    expect(normalizeJob({ ...posting, title }, context)).toEqual({ ok: false, reason: 'no-vacancy' });
  });

  it.each(['Talent Acquisition Specialist', 'Application Engineer', 'Pipeline Engineer', 'Test Engineer'])(
    'keeps "%s"',
    (title) => {
      expect(normalizeJob({ ...posting, title }, context).ok).toBe(true);
    },
  );

  it('keeps ids stable and gives copies of one role the same fingerprint', () => {
    const read = (job: RawJob, from: typeof context) => {
      const result = normalizeJob(job, from);
      if (!result.ok) throw new Error(result.reason);
      return result.job;
    };
    const original = read(posting, context);
    const edited = read({ ...posting, descriptionHtml: 'changed' }, context);
    const copy = read(
      {
        ...posting,
        externalId: '7',
        company: 'Acme Technologies Pvt. Ltd.',
        title: 'Senior Backend Engineer (Bangalore)',
      },
      { source: 'board', board: 'x' },
    );
    expect(edited.id).toBe(original.id);
    expect(copy.id).not.toBe(original.id);
    expect(copy.fingerprint).toBe(original.fingerprint);
  });
});
