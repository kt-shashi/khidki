import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { ListedJob } from '@khidki/core/browser';
import { Catalogue, openReadOnly } from '@khidki/db';
import { JobIndex } from '@khidki/search';

/** The repository root, found by its lock file, whichever folder the build starts in. */
function findRoot(from: string): string {
  if (existsSync(join(from, 'package-lock.json'))) return from;
  const parent = dirname(from);
  return parent === from ? process.cwd() : findRoot(parent);
}

/** The time every page of this build agrees on. Scripts bring ages up to date in the browser. */
export const builtAt = new Date();

const root = findRoot(process.cwd());
const path = process.env['DATABASE_PATH'];
const db = openReadOnly(path ? resolve(root, path) : join(root, 'data', 'khidki.db'));
const catalogue = new Catalogue(db, builtAt);

/** Every listed job, in the order lists show them. Read once, when the build starts. */
export const jobs: readonly ListedJob[] = catalogue.jobs();
export const index = new JobIndex(jobs);
export const sources = new Map(catalogue.sources().map((source) => [source.source, source]));
db.close();

/** When the feeds were last read, or null before the first time. */
export const checkedAt = [...sources.values()].reduce<string | null>(
  (latest, { lastSuccessAt }) =>
    lastSuccessAt && (!latest || lastSuccessAt > latest) ? lastSuccessAt : latest,
  null,
);

export interface Company {
  name: string;
  slug: string;
  jobs: ListedJob[];
  /** How many of them the employer's own page vouches for. */
  counted: number;
}

/** Employers with a job open now, from A to Z. */
export const companies: readonly Company[] = [...Map.groupBy(jobs, ({ company }) => company.slug).entries()]
  .map(([slug, theirs]) => ({
    slug,
    name: theirs[0]?.company.name ?? slug,
    jobs: theirs,
    counted: theirs.filter(({ verified }) => verified).length,
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
