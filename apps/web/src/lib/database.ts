import 'server-only';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Directory, JobSearch, openReadOnly } from '@khidki/db';

/** The repository root, found by its lock file, whichever folder the server starts in. */
function findRoot(from: string): string {
  if (existsSync(join(from, 'package-lock.json'))) return from;
  const parent = dirname(from);
  return parent === from ? process.cwd() : findRoot(parent);
}

function open() {
  const root = findRoot(process.cwd());
  const path = process.env['DATABASE_PATH'];
  const db = openReadOnly(path ? resolve(root, path) : join(root, 'data', 'khidki.db'));
  return { search: new JobSearch(db), directory: new Directory(db) };
}

type Data = ReturnType<typeof open>;
const shared = globalThis as typeof globalThis & { khidki?: Data };

/** One read-only connection per process, kept across reloads during development. */
export function data(): Data {
  return (shared.khidki ??= open());
}
