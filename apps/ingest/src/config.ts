import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';

const ROOT = resolve(import.meta.dirname, '../../..');

const envSchema = z.object({
  DATABASE_PATH: z.string().optional(),
  CRAWLER_USER_AGENT: z.string().min(3).optional(),
});

export interface Config {
  databasePath: string;
  dataDirectory: string;
  userAgent: string;
}

/** Read settings from the environment, after loading `.env` when there is one. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const file = join(ROOT, '.env');
  if (existsSync(file)) process.loadEnvFile(file);

  // An empty line in .env, or a setting left blank on GitHub, means "not set".
  const settings = envSchema.parse(
    Object.fromEntries(Object.entries(env).filter(([, value]) => value !== '')),
  );
  const dataDirectory = join(ROOT, 'data');
  return {
    dataDirectory,
    databasePath: settings.DATABASE_PATH
      ? resolve(ROOT, settings.DATABASE_PATH)
      : join(dataDirectory, 'khidki.db'),
    // Plain by default. Anyone running this regularly should set a name and a
    // contact page, so publishers know who is reading: see .env.example.
    userAgent: settings.CRAWLER_USER_AGENT ?? 'job-indexer/0.1',
  };
}
