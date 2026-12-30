import type { RawJob, SourceId } from '@khidki/core';
import type { HttpClient } from './http/client.ts';

/** One employer's page on a hiring system, or one feed of a job board. */
export interface Board {
  source: SourceId;
  /** The identifier the source uses, such as the company part of the board's address. */
  board: string;
  /** Needed for systems whose feed leaves the employer's name out. */
  company?: string;
  /** The employer hires in India by default, so a bare "Remote" means remote in India. */
  indian?: boolean;
}

export interface Feed {
  /** Every posting the source returned, whether or not it could be read. */
  size: number;
  jobs: RawJob[];
  /** The source's mark for this version of the feed, if it gives one. */
  etag?: string | null;
}

export interface ReadOptions {
  /** Leave descriptions out where the source allows it. Enough to see where jobs are. */
  brief?: boolean;
  /**
   * The mark from the last read. When the feed has not changed since, the source
   * says so in a few bytes and `read` throws `NotModifiedError`.
   */
  etag?: string | null;
}

/**
 * Knows how to read one source, and nothing else. A connector translates; it
 * does not judge. Whether a job suits India is decided later, in one place.
 */
export interface Connector {
  source: SourceId;
  /** `complete` when a feed lists every open job, `recent` when it lists only the newest. */
  coverage: 'complete' | 'recent';
  /** For `recent` feeds: how many days a job stays once the feed no longer lists it. */
  lifetimeDays?: number;
  /** Milliseconds to leave between requests, and the site they apply to. */
  pace: { site: string; intervalMs: number };
  /**
   * For APIs that answer only to a key: the site, and which setting holds the
   * value of each parameter. A source whose key is missing is not read.
   */
  key?: { site: string; settings: Record<string, string> };
  read(board: Board, http: HttpClient, options?: ReadOptions): Promise<Feed>;
  /**
   * Look up the employer's proper name, for feeds that leave it out. Used once,
   * when a board is first found, so that people see "OpenAI" and not "Openai".
   */
  findName?(board: string, http: HttpClient): Promise<string | null>;
}
