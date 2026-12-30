import { parseArgs } from 'node:util';
import { findSource } from '@khidki/core';
import { Catalogue, JobStore, openDatabase } from '@khidki/db';
import { CONNECTORS, HttpClient, type Board } from '@khidki/sources';
import { loadConfig, loadKeys, type Config } from './config.ts';
import { ingest } from './pipeline.ts';
import { OptOutList, loadBoards, loadOptOuts } from './registry.ts';
import { describeRun } from './report.ts';

const HELP = `Read job feeds and update the database.

  npm run ingest                                   read every board once
  npm run ingest -- --source lever                 read one source
  npm run ingest -- --source lever --board cred    read one board
  npm run ingest -- --every 6h                     keep running, once every six hours
  npm run ingest -- --fresh                        read feeds in full, even if they have not changed
  npm run ingest -- --tidy                         apply removals from data/opt-outs.json, and read nothing

Use --fresh once after changing how jobs are read, so that every job is read by the new rules.

Boards are listed in data/boards/. Publishers who asked to be left out are in data/opt-outs.json.`;

function parseInterval(text: string): number {
  const match = /^(\d+)(m|h)$/.exec(text);
  const minutes = match ? Number(match[1]) * (match[2] === 'h' ? 60 : 1) : 0;
  // Publishers cache their feeds for about an hour, so reading more often gains nothing.
  if (minutes < 60) throw new Error(`--every takes a time of at least 1h, such as "6h". Got "${text}".`);
  return minutes * 60_000;
}

function chooseBoards(all: Board[], source?: string, board?: string): Board[] {
  if (source && !findSource(source)) throw new Error(`Unknown source "${source}".`);
  if (board && !source) throw new Error('--board needs --source.');
  const chosen = all.filter(
    (entry) => (!source || entry.source === source) && (!board || entry.board === board),
  );
  if (chosen.length === 0) throw new Error('No matching boards in data/boards/.');
  return chosen;
}

interface RunOptions {
  source?: string | undefined;
  board?: string | undefined;
  fresh?: boolean | undefined;
  tidy?: boolean | undefined;
}

async function runOnce(config: Config, { source, board, fresh, tidy }: RunOptions): Promise<boolean> {
  const started = performance.now();
  const keys = loadKeys(Object.values(CONNECTORS));
  const readable = loadBoards(config.dataDirectory).filter((entry) => !keys.missing.includes(entry.source));
  const boards = tidy ? [] : chooseBoards(readable, source, board);
  const db = openDatabase(config.databasePath);
  try {
    const http = new HttpClient({
      userAgent: config.userAgent,
      intervals: Object.fromEntries(
        Object.values(CONNECTORS).map(({ pace }) => [pace.site, pace.intervalMs]),
      ),
      keys: keys.bySite,
    });
    const store = new JobStore(db);
    // Without a key there is no leave to show a source's jobs either.
    for (const name of keys.missing) {
      console.log(`${findSource(name)?.name ?? name} is left out: its key is not set. See .env.example.`);
      store.removeSource(name);
    }
    let done = 0;
    const outcomes = await ingest({
      boards,
      connectors: CONNECTORS,
      http,
      store,
      optOuts: new OptOutList(loadOptOuts(config.dataDirectory)),
      fresh: fresh ?? false,
      retire: board === undefined,
      onBoard: () => {
        done++;
        if (done % 50 === 0) console.log(`${done} of ${boards.length} boards read`);
      },
    });
    console.log(
      `\n${describeRun(outcomes, new Catalogue(db).totals(), (performance.now() - started) / 1000)}`,
    );
    return tidy === true || outcomes.some((outcome) => outcome.error === null);
  } finally {
    db.close();
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      source: { type: 'string' },
      board: { type: 'string' },
      every: { type: 'string' },
      fresh: { type: 'boolean' },
      tidy: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  const interval = values.every ? parseInterval(values.every) : null;
  const config = loadConfig();

  for (;;) {
    const anySuccess = await runOnce(config, values);
    if (interval === null) {
      if (!anySuccess) process.exitCode = 1;
      return;
    }
    console.log(`Next run at ${new Date(Date.now() + interval).toLocaleString('en-IN')}.`);
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
