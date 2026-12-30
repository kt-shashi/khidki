import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { loadKeys } from './config.ts';
import { parseCsv, parseDirectory } from './directory.ts';
import { loadBoards, loadOptOuts, saveBoards } from './registry.ts';

let directory: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'khidki-'));
});
afterEach(() => rmSync(directory, { recursive: true }));

it('writes boards sorted, one per line, and reads them back', () => {
  saveBoards(directory, 'lever', [{ board: 'zeta', company: 'Zeta', indian: true }, { board: 'acme' }]);
  const text = readFileSync(join(directory, 'boards', 'lever.json'), 'utf8');
  expect(text).toBe('[\n  {"board":"acme"},\n  {"board":"zeta","company":"Zeta","indian":true}\n]\n');
  expect(loadBoards(directory).filter(({ source }) => source === 'lever')).toEqual([
    { source: 'lever', board: 'acme' },
    { source: 'lever', board: 'zeta', company: 'Zeta', indian: true },
  ]);
});

it('always reads the job-board feeds, and skips excluded boards', () => {
  saveBoards(directory, 'lever', [{ board: 'acme' }, { board: 'Portal' }]);
  writeFileSync(
    join(directory, 'boards', 'excluded.json'),
    JSON.stringify([{ source: 'lever', board: 'portal', reason: 'reposts' }]),
  );
  expect(loadBoards(directory).map(({ source, board }) => `${source}/${board}`)).toEqual([
    'lever/acme',
    'himalayas/india',
    'jobicy/india',
    'adzuna/india',
  ]);
});

it('collects the keys that sources need, and names those without one', () => {
  const key = { site: 'api.test', settings: { id: 'TEST_ID', key: 'TEST_KEY' } };
  const connectors = [{ source: 'adzuna', key } as const, { source: 'lever' } as const];
  const found = { bySite: { 'api.test': { id: 'a', key: 'b' } }, missing: [] };
  expect(loadKeys(connectors, { TEST_ID: 'a', TEST_KEY: 'b\n' })).toEqual(found);
  expect(loadKeys(connectors, { TEST_ID: 'a', TEST_KEY: '' })).toEqual({ bySite: {}, missing: ['adzuna'] });
});

it('refuses an opt-out file it does not fully understand', () => {
  expect(loadOptOuts(directory)).toEqual({ sources: [], companies: [], boards: [], urls: [] });
  writeFileSync(
    join(directory, 'opt-outs.json'),
    JSON.stringify({ sources: [], companies: [], boards: [], url: [] }),
  );
  expect(() => loadOptOuts(directory)).toThrow();
});

it('reads directories with quoted names, and only the systems it supports', () => {
  expect(parseCsv('a,"b, ""c""\nd"\r\n1,2')).toEqual([
    ['a', 'b, "c"\nd'],
    ['1', '2'],
  ]);
  const csv =
    'ats,slug,company_name,open_jobs\nlever,acme,"Acme, Inc.",3\nbamboohr,other,Other,1\nashby,zeta,,2\n';
  expect(parseDirectory(csv)).toEqual([
    { source: 'lever', board: 'acme', company: 'Acme, Inc.' },
    { source: 'ashby', board: 'zeta' },
  ]);
  expect(parseDirectory('ats_vendor,company_name,board_slug\nlever,"CRED",cred')).toEqual([
    { source: 'lever', board: 'cred', company: 'CRED' },
  ]);
  expect(() => parseDirectory('name\nx')).toThrow('columns');
});
