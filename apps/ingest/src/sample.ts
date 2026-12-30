import { normalizeJob, type Job, type RawJob } from '@khidki/core';
import type { JobStore } from '@khidki/db';

/** Not on any list of employers, so the next real read of this source clears it away. */
export const SAMPLE_BOARD = { source: 'greenhouse', board: 'sample' } as const;

const DAY = 86_400_000;
const LARGE_EMPLOYER = 'Example Large Employer';
const EMPLOYERS = ['Example Foods', 'Sample Software', 'Test Motors', '1st Trial Bank'];
const ROLES = [
  { title: 'Software Engineer', skill: 'React, Node.js and SQL', years: '3-5 years of experience' },
  { title: 'Data Analyst', skill: 'Python and SQL', years: '1-3 years of experience' },
  { title: 'Chartered Accountant', skill: 'Excel and Tally', years: '6+ years of experience' },
  { title: 'Sales Intern', skill: 'clear Hindi and English', years: 'No experience needed' },
  { title: 'Lead Product Designer', skill: 'Figma', years: '9+ years of experience' },
];
const PLACES: Pick<RawJob, 'locations' | 'remoteRegions' | 'workMode'>[] = [
  { locations: [{ text: 'Bengaluru, India' }] },
  { locations: [{ text: 'Gurugram, India' }, { text: 'Noida, India' }], workMode: 'hybrid' },
  { locations: [{ text: 'Remote, India' }], workMode: 'remote' },
  { locations: [{ text: 'Remote' }], remoteRegions: ['Worldwide'], workMode: 'remote' },
  { locations: [{ text: 'Pune, India' }] },
];

const pick = <T>(list: readonly T[], at: number): T => list[at % list.length] as T;

/** Invented postings of every kind, with enough from one employer to fill more than one page. */
function samplePostings(now: Date): RawJob[] {
  return Array.from({ length: 90 }, (_, at) => {
    const role = pick(ROLES, at);
    const company = at % 3 === 0 ? pick(EMPLOYERS, at / 3) : LARGE_EMPLOYER;
    return {
      externalId: String(at),
      title: at % 7 === 0 ? `Senior ${role.title} (Trial ${at})` : `${role.title} ${at}`,
      company,
      url: `https://jobs.example/${at}`,
      ...pick(PLACES, Math.floor(at / 2)),
      salary:
        at % 4 === 0 ? { min: 600_000 + at * 10_000, max: null, currency: 'INR', period: 'year' } : null,
      descriptionHtml: `
        <p>This opening is invented. It is here so that the site can be tried without reading any feed.</p>
        <h3>What you will do</h3>
        <ul><li>Show how a list of duties looks on a page.</li><li>Take up a second line, as real duties do.</li></ul>
        <h3>Requirements</h3>
        <ul><li>${role.years}.</li><li>Working knowledge of ${role.skill}.</li></ul>`,
      postedAt: new Date(now.getTime() - at * 1.7 * DAY).toISOString(),
    };
  });
}

/** Fill a store with sample jobs, by the same rules real postings go through. */
export function addSampleJobs(store: JobStore, now = new Date()): Job[] {
  const jobs = samplePostings(now).flatMap((posting) => {
    const result = normalizeJob(posting, SAMPLE_BOARD);
    return result.ok ? [result.job] : [];
  });
  store.saveBoard({ ...SAMPLE_BOARD, coverage: 'complete', feedSize: jobs.length, jobs, readAt: now });
  store.shareTheDay();
  store.compact();
  return jobs;
}
