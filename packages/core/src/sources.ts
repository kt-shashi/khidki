/**
 * Every place Khidki reads jobs from, and what its publisher asks in return.
 * The site shows this list to visitors, so the wording is meant for them.
 */
export interface Source {
  id: string;
  name: string;
  /**
   * `employer`: the hiring system an employer publishes through. Postings are the originals.
   * `job-board`: another site's collection, shared on conditions that include credit.
   */
  kind: 'employer' | 'job-board';
  homepage: string;
  /** Where the public feed is documented. */
  documentation: string;
  /** What the publisher asks for, in a sentence. */
  conditions: string;
}

export const SOURCES = [
  {
    id: 'greenhouse',
    name: 'Greenhouse',
    kind: 'employer',
    homepage: 'https://www.greenhouse.com',
    documentation: 'https://developers.greenhouse.io/job-board.html',
    conditions: 'Published job data is public and needs no key.',
  },
  {
    id: 'lever',
    name: 'Lever',
    kind: 'employer',
    homepage: 'https://www.lever.co',
    documentation: 'https://github.com/lever/postings-api',
    conditions: 'Published postings are public. One request per second at most.',
  },
  {
    id: 'ashby',
    name: 'Ashby',
    kind: 'employer',
    homepage: 'https://www.ashbyhq.com',
    documentation: 'https://developers.ashbyhq.com/docs/public-job-posting-api',
    conditions: 'Published postings are public and need no key.',
  },
  {
    id: 'workable',
    name: 'Workable',
    kind: 'employer',
    homepage: 'https://www.workable.com',
    documentation: 'https://help.workable.com/hc/en-us/articles/115012771647',
    conditions: 'Its robots.txt welcomes search, and asks that nothing be used to train AI.',
  },
  {
    id: 'recruitee',
    name: 'Recruitee',
    kind: 'employer',
    homepage: 'https://recruitee.com',
    documentation: 'https://docs.recruitee.com/reference/offers',
    conditions: 'Published offers are public and need no key.',
  },
  {
    id: 'himalayas',
    name: 'Himalayas',
    kind: 'job-board',
    homepage: 'https://himalayas.app',
    documentation: 'https://himalayas.app/api',
    conditions: 'Credit with a link, keep its apply links unchanged, and pass nothing on to other job sites.',
  },
  {
    id: 'jobicy',
    name: 'Jobicy',
    kind: 'job-board',
    homepage: 'https://jobicy.com',
    documentation: 'https://jobicy.com/jobs-rss-feed',
    conditions: 'Credit with a direct link, and send every application to its own listing.',
  },
] as const satisfies readonly Source[];

export type SourceId = (typeof SOURCES)[number]['id'];

const BY_ID = new Map<string, Source>(SOURCES.map((source) => [source.id, source]));

export function findSource(id: string): Source | undefined {
  return BY_ID.get(id);
}
