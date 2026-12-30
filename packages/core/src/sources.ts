/**
 * Every place Khidki reads jobs from, with the publisher's own words on reuse.
 *
 * This is the project's permission record. A source is only added once its
 * terms and robots.txt have been read, and the site shows this list to visitors.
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
  permission: {
    /** Copied word for word from `url`. */
    words: string;
    url: string;
    /** When a person last compared the two, as YYYY-MM-DD. */
    checked: string;
  };
  /** What Khidki does to honour it, in a sentence. */
  practice: string;
}

export const SOURCES = [
  {
    id: 'greenhouse',
    name: 'Greenhouse',
    kind: 'employer',
    homepage: 'https://www.greenhouse.com',
    permission: {
      words: 'Only the application submission endpoint … requires Basic Auth.',
      url: 'https://docs.greenhouse.io/job-board.html',
      checked: '2026-12-30',
    },
    practice: 'Reads published jobs from the public job board API, and never submits applications.',
  },
  {
    id: 'lever',
    name: 'Lever',
    kind: 'employer',
    homepage: 'https://www.lever.co',
    permission: {
      words:
        'Note that all job postings in the published state are publicly viewable. These jobs may be scraped by third parties.',
      url: 'https://github.com/lever/postings-api',
      checked: '2026-12-30',
    },
    practice: 'Reads published postings, at most one a second, as its robots.txt asks.',
  },
  {
    id: 'ashby',
    name: 'Ashby',
    kind: 'employer',
    homepage: 'https://www.ashbyhq.com',
    permission: {
      words:
        'If your job posting was listed on your Ashby job board at any time, the job posting links can be scraped by external job boards',
      url: 'https://docs.ashbyhq.com/job-postings',
      checked: '2026-12-30',
    },
    practice: 'Reads listed postings only. Unlisted ones are skipped.',
  },
  {
    id: 'workable',
    name: 'Workable',
    kind: 'employer',
    homepage: 'https://www.workable.com',
    permission: {
      words: 'Content-Signal: search=yes, ai-input=yes, ai-train=no',
      url: 'https://apply.workable.com/robots.txt',
      checked: '2026-12-30',
    },
    practice: 'Reads the public careers widget slowly, and trains no AI on it.',
  },
  {
    id: 'kula',
    name: 'Kula',
    kind: 'employer',
    homepage: 'https://www.kula.ai',
    permission: {
      words: 'An automatic feed of your published jobs at /feed, for simple syndication.',
      url: 'https://support.kula.ai/articles/8991496324-careers-page-setup',
      checked: '2026-12-30',
    },
    practice: 'Reads the feed each careers page offers.',
  },
  {
    id: 'himalayas',
    name: 'Himalayas',
    kind: 'job-board',
    homepage: 'https://himalayas.app',
    permission: {
      words:
        'You may use the API in personal and commercial integrations, including showing Himalayas jobs on your own job board, website or app.',
      url: 'https://himalayas.app/terms',
      checked: '2026-12-30',
    },
    practice: 'Credits Himalayas, keeps its apply links, and passes its jobs on to nobody.',
  },
  {
    id: 'jobicy',
    name: 'Jobicy',
    kind: 'job-board',
    homepage: 'https://jobicy.com',
    permission: {
      words:
        'Please ensure Jobicy is clearly credited with a direct link to the source, and all application buttons redirect to the original job URL provided in this feed.',
      url: 'https://jobicy.com/api/jobs?count=1',
      checked: '2026-12-30',
    },
    practice: 'Credits Jobicy, and sends every application to its own listing.',
  },
  {
    id: 'adzuna',
    name: 'Adzuna',
    kind: 'job-board',
    homepage: 'https://www.adzuna.in',
    permission: {
      words:
        'Showing our job listings on a publicly accessible job website or app, with Adzuna attribution and our links, without charging users, does not need a commercial licence.',
      url: 'https://developer.adzuna.com/docs/terms_of_service',
      checked: '2026-12-30',
    },
    practice:
      'Reads its official API with a key, names Adzuna beside each job, keeps its links, and leaves its jobs out of every count.',
  },
] as const satisfies readonly Source[];

export type SourceId = (typeof SOURCES)[number]['id'];

const BY_ID = new Map<string, Source>(SOURCES.map((source) => [source.id, source]));

export function findSource(id: string): Source | undefined {
  return BY_ID.get(id);
}
