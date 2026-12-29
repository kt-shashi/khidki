import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { findSource } from '@khidki/core';
import { CONNECTORS, HttpClient, type Board } from '@khidki/sources';
import { loadConfig } from './config.ts';
import { discover, isTrialBoard, mergeBoards, type Finding } from './discover.ts';
import { parseDirectory } from './directory.ts';
import { OptOutList, loadBoards, loadExcluded, loadOptOuts, saveBoards } from './registry.ts';

/** 31,000 employer boards, shared by StoreSignal under CC BY 4.0. Credits are in data/boards/README.md. */
const DEFAULT_DIRECTORY = 'https://raw.githubusercontent.com/storesignalhq/ats-job-boards/main/boards.csv';

const HELP = `Find employers with jobs for India, and add their boards to data/boards/.

  npm run discover -- --source greenhouse     check every Greenhouse board in the directory
  npm run discover -- --directory boards.csv  use another list of employer boards

A full pass takes from minutes to over an hour, because each site is read slowly.
It can be stopped at any time: the next run continues where it left off.`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      source: { type: 'string' },
      directory: { type: 'string', default: DEFAULT_DIRECTORY },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  if (values.source && !findSource(values.source)) throw new Error(`Unknown source "${values.source}".`);

  const config = loadConfig();
  const http = new HttpClient({
    userAgent: config.userAgent,
    retries: 3,
    intervals: Object.fromEntries(Object.values(CONNECTORS).map(({ pace }) => [pace.site, pace.intervalMs])),
  });

  const csv = values.directory.startsWith('http')
    ? await http.getText(values.directory)
    : readFileSync(values.directory, 'utf8');
  const optOuts = new OptOutList(loadOptOuts(config.dataDirectory));
  const excluded = loadExcluded(config.dataDirectory);
  const wanted = (board: Board) =>
    (!values.source || board.source === values.source) &&
    !excluded.has(`${board.source}/${board.board.toLowerCase()}`) &&
    !optOuts.coversBoard(board) &&
    !isTrialBoard(board);
  const candidates = parseDirectory(csv).filter(wanted);

  const cache = join(config.dataDirectory, 'cache');
  mkdirSync(cache, { recursive: true });
  const cacheFile = (source: string) => join(cache, `discovery-${source}.jsonl`);
  const readCache = (source: string): Finding[] =>
    existsSync(cacheFile(source))
      ? readFileSync(cacheFile(source), 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((line) => JSON.parse(line) as Finding)
      : [];

  const sources = [...new Set(candidates.map((board) => board.source))];
  const checked = new Set(
    sources.flatMap((source) => readCache(source).map(({ board }) => `${source}/${board.board}`)),
  );
  const remaining = candidates.filter(({ source, board }) => !checked.has(`${source}/${board}`));
  console.log(`${candidates.length} boards in the directory, ${remaining.length} still to check.`);

  let done = 0;
  let failed = 0;
  const progress = () => {
    if (++done % 250 === 0)
      console.log(`${done} of ${remaining.length} checked, ${failed} could not be read`);
  };
  await discover({
    candidates: remaining,
    connectors: CONNECTORS,
    http,
    onFinding: (finding) => {
      appendFileSync(cacheFile(finding.board.source), `${JSON.stringify(finding)}\n`);
      progress();
    },
    onError: () => {
      failed++;
      progress();
    },
  });

  const known = loadBoards(config.dataDirectory);
  for (const source of sources) {
    const useful = readCache(source).filter((finding) => finding.open > 0 && wanted(finding.board));
    const merged = mergeBoards(
      known.filter((board) => board.source === source),
      useful.map((finding) => finding.board),
    );
    saveBoards(config.dataDirectory, source, merged);
    console.log(`${source}: ${useful.length} boards with jobs for India, ${merged.length} now listed.`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
