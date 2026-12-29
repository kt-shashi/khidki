import { normalizeJob, type SourceId } from '@khidki/core';
import type { Board, Connector, HttpClient } from '@khidki/sources';
import { eachWithLimit } from './pipeline.ts';

export interface Finding {
  board: Board;
  /** Postings on the board, those open to people in India, and those located there. */
  total: number;
  open: number;
  located: number;
}

const LANES = 6;
/** From this share of jobs in India, a bare "Remote" on the board is read as remote in India. */
const INDIAN_SHARE = 0.6;
const FEWEST_JOBS_TO_JUDGE = 2;

/** Hiring systems let employers practise on boards full of made-up jobs. */
export const isTrialBoard = ({ board, company }: Board) =>
  /sandbox|^demo\b/i.test(`${board} ${company ?? ''}`);

/** A missing name is a blemish and not a reason to lose the board. */
async function nameEmployer(board: Board, connector: Connector, http: HttpClient): Promise<string | null> {
  try {
    return (await connector.findName?.(board.board, http)) ?? null;
  } catch {
    return null;
  }
}

/** Look at one board and count what it offers people in India. */
export async function inspect(board: Board, connector: Connector, http: HttpClient): Promise<Finding> {
  const feed = await connector.read(board, http, { brief: true });
  const listed = feed.jobs.flatMap((raw) => {
    const result = normalizeJob(raw, board);
    return result.ok ? [result.job] : [];
  });
  const company = board.company ?? (listed.length > 0 ? await nameEmployer(board, connector, http) : null);
  const located = listed.filter((job) => job.scope === 'india' || job.scope === 'remote-india').length;
  const indian = feed.size >= FEWEST_JOBS_TO_JUDGE && located / feed.size >= INDIAN_SHARE;
  return {
    board: { ...board, ...(company ? { company } : {}), ...(indian ? { indian } : {}) },
    total: feed.size,
    open: listed.length,
    located,
  };
}

export interface DiscoverOptions {
  candidates: Board[];
  connectors: Readonly<Record<SourceId, Connector>>;
  http: HttpClient;
  /** Called for every board that could be read, with or without jobs for India. */
  onFinding: (finding: Finding) => void;
  onError: (board: Board, error: unknown) => void;
}

/** Go through a directory of employer boards to find the ones with jobs for India. */
export async function discover({ candidates, connectors, http, onFinding, onError }: DiscoverOptions) {
  const bySource = Map.groupBy(candidates, (board) => board.source);
  await Promise.all(
    [...bySource].map(([source, boards]) =>
      eachWithLimit(boards, LANES, async (board) => {
        try {
          onFinding(await inspect(board, connectors[source], http));
        } catch (error) {
          onError(board, error);
        }
      }),
    ),
  );
}

/** Add newly found boards to the known ones. What a person wrote by hand is kept. */
export function mergeBoards(known: Board[], found: Board[]): Board[] {
  const merged = new Map(found.map((board) => [board.board.toLowerCase(), board]));
  for (const board of known) {
    const key = board.board.toLowerCase();
    merged.set(key, { ...merged.get(key), ...board });
  }
  return [...merged.values()];
}
