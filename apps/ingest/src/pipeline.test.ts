import type { RawJob, SourceId } from '@khidki/core';
import { Catalogue, JobStore, openDatabase } from '@khidki/db';
import {
  CONNECTORS,
  HttpClient,
  NotFoundError,
  NotModifiedError,
  type Board,
  type Connector,
} from '@khidki/sources';
import { describe, expect, it } from 'vitest';
import { discover, isTrialBoard, mergeBoards, type Finding } from './discover.ts';
import { eachWithLimit, ingest } from './pipeline.ts';
import { NOBODY, OptOutList, type OptOuts } from './registry.ts';
import { describeRun } from './report.ts';

const NOW = new Date('2026-12-30T06:00:00.000Z');
const http = new HttpClient({ userAgent: 'test/1' });

const posting = (id: string, overrides: Partial<RawJob> = {}): RawJob => ({
  externalId: id,
  title: `Engineer ${id}`,
  company: 'Acme',
  url: `https://jobs.example/${id}`,
  locations: [{ text: 'Bengaluru, India' }],
  ...overrides,
});

type Answers = Record<string, RawJob[] | Error>;

/** Real connectors, with reading replaced by prepared answers for each board. */
function pretend(answers: Answers): Record<SourceId, Connector> {
  const read = ({ source, board }: Board) => {
    const answer = answers[`${source}/${board}`] ?? new NotFoundError('gone');
    return answer instanceof Error
      ? Promise.reject(answer)
      : Promise.resolve({ size: answer.length, jobs: answer });
  };
  const findName = (board: string) => Promise.resolve(`${board} Ltd`);
  const connectors = { ...CONNECTORS };
  for (const id of Object.keys(CONNECTORS) as SourceId[]) {
    connectors[id] = { ...CONNECTORS[id], read, findName };
  }
  return connectors;
}

function setUp() {
  const db = openDatabase(':memory:');
  const run = (boards: Board[], answers: Answers, optOuts: Partial<OptOuts> = {}, now = NOW) =>
    ingest({
      boards,
      connectors: pretend(answers),
      http,
      store: new JobStore(db),
      optOuts: new OptOutList({ ...NOBODY, ...optOuts }),
      now: () => now,
    });
  const titles = () =>
    new Catalogue(db, NOW)
      .jobs()
      .map((job) => job.title)
      .sort();
  return { db, run, titles };
}

const acme: Board = { source: 'greenhouse', board: 'acme' };
const globex: Board = { source: 'lever', board: 'globex', company: 'Globex' };

describe('ingest', () => {
  it('keeps jobs for India and counts what it saw', async () => {
    const { run, titles } = setUp();
    const [outcome] = await run([acme], {
      'greenhouse/acme': [posting('1'), posting('2', { locations: [{ text: 'Berlin, Germany' }] })],
    });
    expect(outcome).toMatchObject({ seen: 2, kept: 1, added: 1, error: null });
    expect(titles()).toEqual(['Engineer 1']);
  });

  it('carries on when one board breaks, and leaves its jobs online', async () => {
    const { run, titles, db } = setUp();
    await run([acme, globex], { 'greenhouse/acme': [posting('1')], 'lever/globex': [posting('2')] });
    const outcomes = await run([acme, globex], {
      'greenhouse/acme': new Error('HTTP 503'),
      'lever/globex': [posting('2'), posting('3')],
    });
    expect(outcomes.map(({ error }) => error).sort()).toEqual(['HTTP 503', null].sort());
    expect(titles()).toEqual(['Engineer 1', 'Engineer 2', 'Engineer 3']);
    expect(describeRun(outcomes, new Catalogue(db, NOW).totals(), 3)).toContain(
      '1 × HTTP 503 (e.g. greenhouse/acme)',
    );
  });

  it('keeps every job of a board that has not changed, and marks them as just checked', async () => {
    const { run, titles, db } = setUp();
    const tomorrow = new Date(NOW.getTime() + 86_400_000);
    await run([acme], { 'greenhouse/acme': [posting('1')] });
    const [outcome] = await run([acme], { 'greenhouse/acme': new NotModifiedError('same') }, {}, tomorrow);
    expect(outcome).toMatchObject({ unchanged: true, error: null });
    expect(titles()).toEqual(['Engineer 1']);
    expect(new Catalogue(db, NOW).jobs()[0]?.lastSeenAt).toBe(tomorrow.toISOString());
  });

  it('applies a removal request without reading any feed', async () => {
    const { run, titles } = setUp();
    await run([acme, globex], {
      'greenhouse/acme': [posting('1')],
      'lever/globex': [posting('2', { company: 'Globex' })],
    });
    await run([], {}, { companies: ['Acme Pvt. Ltd.'] });
    expect(titles()).toEqual(['Engineer 2']);
  });

  it('closes the jobs of an employer that has left the system, after a second look', async () => {
    const { run, titles } = setUp();
    await run([acme], { 'greenhouse/acme': [posting('1')] });
    const day = (n: number) => new Date(NOW.getTime() + n * 86_400_000);
    await run([acme], {}, {}, day(1));
    expect(titles()).toHaveLength(1);
    await run([acme], {}, {}, day(2));
    expect(titles()).toHaveLength(0);
  });
});

it('drops the jobs of a board that has left the list, unless only some boards are read', async () => {
  const { db, titles } = setUp();
  const old: Board = { source: 'greenhouse', board: 'old' };
  const answers = { 'greenhouse/acme': [posting('1')], 'greenhouse/old': [posting('2')] };
  const read = (boards: Board[], retire: boolean) =>
    ingest({
      boards,
      connectors: pretend(answers),
      http,
      store: new JobStore(db),
      optOuts: new OptOutList(NOBODY),
      retire,
      now: () => NOW,
    });
  await read([acme, old], true);
  await read([acme], false);
  expect(titles()).toEqual(['Engineer 1', 'Engineer 2']);
  await read([acme], true);
  expect(titles()).toEqual(['Engineer 1']);
});

describe('opting out', () => {
  const answers = {
    'greenhouse/acme': [posting('1'), posting('2')],
    'lever/globex': [posting('3', { company: 'Globex' })],
  };

  it.each<[string, Partial<OptOuts>, string[]]>([
    ['one posting', { urls: ['https://jobs.example/1'] }, ['Engineer 2', 'Engineer 3']],
    ['an employer, however its name is written', { companies: ['ACME Pvt. Ltd.'] }, ['Engineer 3']],
    ['a board', { boards: [{ source: 'lever', board: 'Globex' }] }, ['Engineer 1', 'Engineer 2']],
    ['a whole source', { sources: ['greenhouse'] }, ['Engineer 3']],
  ])('removes %s at once and never brings it back', async (_what, optOuts, expected) => {
    const { run, titles } = setUp();
    await run([acme, globex], answers);
    expect(titles()).toHaveLength(3);
    await run([acme, globex], answers, optOuts);
    expect(titles()).toEqual(expected);
  });

  it('stops on a misspelt source, so that no request is silently ignored', () => {
    expect(() => new OptOutList({ ...NOBODY, sources: ['grenhouse'] })).toThrow('Unknown source');
  });
});

describe('discover', () => {
  it('counts jobs for India, names the employer and notices Indian ones', async () => {
    const findings: Finding[] = [];
    const errors: string[] = [];
    await discover({
      candidates: [acme, { source: 'lever', board: 'zeta' }, { source: 'lever', board: 'broken' }],
      connectors: pretend({
        'greenhouse/acme': [
          posting('1', { locations: [{ text: 'Paris, France' }] }),
          posting('2'),
          posting('3', { locations: [{ text: 'Rome, Italy' }] }),
        ],
        'lever/zeta': [posting('4'), posting('5')],
        'lever/broken': new Error('HTTP 500'),
      }),
      http,
      onFinding: (finding) => findings.push(finding),
      onError: (board) => errors.push(board.board),
    });
    expect(findings).toEqual(
      expect.arrayContaining([
        { board: { ...acme, company: 'acme Ltd' }, total: 3, open: 1, located: 1 },
        {
          board: { source: 'lever', board: 'zeta', company: 'zeta Ltd', indian: true },
          total: 2,
          open: 2,
          located: 2,
        },
      ]),
    );
    expect(errors).toEqual(['broken']);
  });

  it('recognises boards that employers only practise on', () => {
    expect(isTrialBoard({ source: 'greenhouse', board: 'imcsandbox33' })).toBe(true);
    expect(isTrialBoard({ source: 'lever', board: 'x', company: 'Acme Sandbox - testing' })).toBe(true);
    expect(isTrialBoard({ source: 'lever', board: 'demandbase', company: 'Demandbase' })).toBe(false);
  });

  it('keeps corrections made by hand when a board is found again', () => {
    const merged = mergeBoards(
      [{ ...globex, company: 'Globex India' }],
      [{ ...globex, company: 'globex', indian: true }],
    );
    expect(merged).toEqual([{ ...globex, company: 'Globex India', indian: true }]);
  });
});

it('runs a limited number of tasks at a time, and all of them', async () => {
  let running = 0;
  let most = 0;
  const done: number[] = [];
  await eachWithLimit([1, 2, 3, 4, 5], 2, async (item) => {
    most = Math.max(most, ++running);
    await new Promise((resolve) => setTimeout(resolve, 1));
    running--;
    done.push(item);
  });
  expect(most).toBe(2);
  expect(done.sort()).toEqual([1, 2, 3, 4, 5]);
});
