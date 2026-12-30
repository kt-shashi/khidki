import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { SourceId } from '@khidki/core';
import type { Connector } from '@khidki/sources';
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

export interface Keys {
  /** What to send to each site, ready for the HTTP client. */
  bySite: Record<string, Record<string, string>>;
  /** Sources that need a key nobody has set. */
  missing: SourceId[];
}

/** Collect the keys that connectors ask for. Call it after `loadConfig`, which reads `.env`. */
export function loadKeys(
  connectors: Iterable<Pick<Connector, 'source' | 'key'>>,
  env: NodeJS.ProcessEnv = process.env,
): Keys {
  const keys: Keys = { bySite: {}, missing: [] };
  for (const { source, key } of connectors) {
    if (!key) continue;
    const values = Object.entries(key.settings).map(
      ([name, setting]) => [name, env[setting]?.trim()] as const,
    );
    if (values.every(([, value]) => value))
      keys.bySite[key.site] = Object.fromEntries(values) as Record<string, string>;
    else keys.missing.push(source);
  }
  return keys;
}
