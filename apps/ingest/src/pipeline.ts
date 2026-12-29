import { normalizeJob, type Job, type SourceId } from '@khidki/core';
import type { JobStore } from '@khidki/db';
import { NotFoundError, type Board, type Connector, type Feed, type HttpClient } from '@khidki/sources';
import type { OptOutList } from './registry.ts';

export interface BoardOutcome {
  board: Board;
  /** Postings in the feed, and how many of them people in India can do. */
  seen: number;
  kept: number;
  added: number;
  closed: number;
  error: string | null;
}

export interface PipelineOptions {
  boards: Board[];
  connectors: Readonly<Record<SourceId, Connector>>;
  http: HttpClient;
  store: JobStore;
  optOuts: OptOutList;
  now?: () => Date;
  onBoard?: (outcome: BoardOutcome) => void;
}

/** Boards of one source being read at once. The HTTP client spaces out their requests. */
const LANES_PER_SOURCE = 4;

/** Run `work` over `items`, a few at a time. */
export async function eachWithLimit<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  const queue = items.values();
  const lane = async () => {
    for (const item of queue) await work(item);
  };
  await Promise.all(Array.from({ length: limit }, lane));
}

function selectJobs(feed: Feed, board: Board, optOuts: OptOutList): Job[] {
  return feed.jobs.flatMap((raw) => {
    const result = normalizeJob(raw, {
      source: board.source,
      board: board.board,
      indianEmployer: board.indian ?? false,
    });
    return result.ok && !optOuts.coversJob(result.job) ? [result.job] : [];
  });
}

/** An employer that has left a hiring system lists nothing there, which is not an error. */
async function readFeed(connector: Connector, board: Board, http: HttpClient): Promise<Feed> {
  try {
    return await connector.read(board, http);
  } catch (error) {
    if (error instanceof NotFoundError) return { size: 0, jobs: [] };
    throw error;
  }
}

/**
 * Read every board and bring the store up to date. Boards fail one by one:
 * a broken source never stops the others, and never takes its jobs offline.
 */
export async function ingest(options: PipelineOptions): Promise<BoardOutcome[]> {
  const { connectors, http, store, optOuts, onBoard, now = () => new Date() } = options;
  const outcomes: BoardOutcome[] = [];

  for (const source of optOuts.entries.sources) store.removeSource(source);
  for (const { source, board } of optOuts.entries.boards) store.removeBoard(source, board);
  for (const company of optOuts.entries.companies) store.removeCompany(company);
  for (const url of optOuts.entries.urls) store.removeUrl(url);

  const readBoard = async (board: Board) => {
    const connector = connectors[board.source];
    const outcome: BoardOutcome = { board, seen: 0, kept: 0, added: 0, closed: 0, error: null };
    try {
      const feed = await readFeed(connector, board, http);
      const jobs = selectJobs(feed, board, optOuts);
      const saved = store.saveBoard({
        source: board.source,
        board: board.board,
        coverage: connector.coverage,
        feedSize: feed.size,
        jobs,
        readAt: now(),
      });
      Object.assign(outcome, {
        seen: feed.size,
        kept: jobs.length,
        added: saved.added,
        closed: saved.closed,
      });
    } catch (error) {
      outcome.error = error instanceof Error ? error.message : String(error);
      store.recordFailure(board.source, board.board, outcome.error, now());
    }
    outcomes.push(outcome);
    onBoard?.(outcome);
  };

  const wanted = options.boards.filter((board) => !optOuts.coversBoard(board));
  const bySource = Map.groupBy(wanted, (board) => board.source);
  await Promise.all(
    [...bySource.values()].map((boards) => eachWithLimit(boards, LANES_PER_SOURCE, readBoard)),
  );

  store.closeExpired(now());
  store.markDuplicates();
  store.purge(now());
  store.compact();
  return outcomes;
}
