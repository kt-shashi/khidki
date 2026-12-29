import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SOURCES, companyKey, findSource, type SourceId } from '@khidki/core';
import type { Board } from '@khidki/sources';
import { z } from 'zod';

const entrySchema = z.strictObject({
  board: z.string().min(1),
  company: z.string().min(1).optional(),
  indian: z.boolean().optional(),
});

/** Switching off a source, an employer, a board or a single posting. */
const optOutSchema = z.strictObject({
  sources: z.array(z.string()),
  companies: z.array(z.string()),
  boards: z.array(z.strictObject({ source: z.string(), board: z.string() })),
  urls: z.array(z.string()),
});

export type OptOuts = z.infer<typeof optOutSchema>;

export const NOBODY: OptOuts = { sources: [], companies: [], boards: [], urls: [] };

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** A job board is one shared feed, so it needs no list of employers. */
const FEEDS: Board[] = SOURCES.filter((source) => source.kind === 'job-board').map((source) => ({
  source: source.id,
  board: 'india',
}));

const excludedSchema = z.array(z.strictObject({ source: z.string(), board: z.string(), reason: z.string() }));

/**
 * Boards left out on purpose, with the reason: mostly job portals and agencies
 * that publish other employers' openings through a hiring system.
 */
export function loadExcluded(dataDirectory: string): Set<string> {
  const path = join(dataDirectory, 'boards', 'excluded.json');
  const entries = existsSync(path) ? excludedSchema.parse(readJson(path)) : [];
  return new Set(entries.map(({ source, board }) => `${source}/${board.toLowerCase()}`));
}

/** Every board to read: `data/boards/<source>.json`, plus the job-board feeds. */
export function loadBoards(dataDirectory: string): Board[] {
  const excluded = loadExcluded(dataDirectory);
  const listed = SOURCES.filter((source) => source.kind === 'employer').flatMap(({ id }) => {
    const path = join(dataDirectory, 'boards', `${id}.json`);
    if (!existsSync(path)) return [];
    return z
      .array(entrySchema)
      .parse(readJson(path))
      .map((entry): Board => ({ source: id, ...entry }))
      .filter(({ source, board }) => !excluded.has(`${source}/${board.toLowerCase()}`));
  });
  return [...listed, ...FEEDS];
}

/** One board per line, sorted, so that a change reads clearly in a diff. */
export function saveBoards(dataDirectory: string, source: SourceId, boards: Omit<Board, 'source'>[]): void {
  const lines = boards
    .toSorted((a, b) => a.board.localeCompare(b.board, 'en'))
    .map(({ board, company, indian }) =>
      JSON.stringify({ board, ...(company ? { company } : {}), ...(indian ? { indian } : {}) }),
    );
  mkdirSync(join(dataDirectory, 'boards'), { recursive: true });
  writeFileSync(
    join(dataDirectory, 'boards', `${source}.json`),
    lines.length > 0 ? `[\n  ${lines.join(',\n  ')}\n]\n` : '[]\n',
  );
}

export function loadOptOuts(dataDirectory: string): OptOuts {
  const path = join(dataDirectory, 'opt-outs.json');
  return existsSync(path) ? optOutSchema.parse(readJson(path)) : NOBODY;
}

/** Answers "did this publisher ask to be left out?" */
export class OptOutList {
  readonly #sources: Set<string>;
  readonly #companies: Set<string>;
  readonly #boards: Set<string>;
  readonly #urls: Set<string>;
  readonly entries: OptOuts;

  constructor(entries: OptOuts) {
    // A typo here would quietly ignore someone's request, so it stops the run.
    for (const source of [...entries.sources, ...entries.boards.map((entry) => entry.source)]) {
      if (!findSource(source)) throw new Error(`Unknown source "${source}" in data/opt-outs.json`);
    }
    this.entries = entries;
    this.#sources = new Set(entries.sources);
    this.#companies = new Set(entries.companies.map(companyKey));
    this.#boards = new Set(entries.boards.map(({ source, board }) => `${source}/${board.toLowerCase()}`));
    this.#urls = new Set(entries.urls);
  }

  coversBoard({ source, board, company }: Board): boolean {
    return (
      this.#sources.has(source) ||
      this.#boards.has(`${source}/${board.toLowerCase()}`) ||
      (company !== undefined && this.#companies.has(companyKey(company)))
    );
  }

  coversJob(job: { company: string; url: string; applyUrl: string }): boolean {
    return (
      this.#companies.has(companyKey(job.company)) || this.#urls.has(job.url) || this.#urls.has(job.applyUrl)
    );
  }
}
