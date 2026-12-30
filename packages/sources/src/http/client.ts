import { ALLOW_ALL, DENY_ALL, parseRobots, type RobotsRules } from './robots.ts';

/** The address does not exist. For a board, the employer has left this system. */
export class NotFoundError extends Error {
  override name = 'NotFoundError';
}

/** Nothing has changed since the version the caller already has. */
export class NotModifiedError extends Error {
  override name = 'NotModifiedError';
}

/** The site's robots.txt asks crawlers to stay away from this address. */
export class DisallowedError extends Error {
  override name = 'DisallowedError';
}

export class HttpError extends Error {
  override name = 'HttpError';
  readonly status: number;

  constructor(status: number, url: string) {
    super(`HTTP ${status} from ${new URL(url).host}`);
    this.status = status;
  }
}

export interface HttpClientOptions {
  /** How the crawler introduces itself. The part before "/" is matched against robots.txt. */
  userAgent: string;
  /** Shortest wait between two requests to one site. A longer crawl-delay always wins. */
  minIntervalMs?: number;
  /** Longer waits for particular sites, by host name or parent domain. */
  intervals?: Record<string, number>;
  /**
   * Parameters that sites ask for as a key, by host name. They are added as a
   * request leaves, so no error, log or connector ever holds them.
   */
  keys?: Record<string, Record<string, string>>;
  timeoutMs?: number;
  retries?: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export interface Answer {
  body: string;
  /** The server's mark for this version, to send back next time. */
  etag: string | null;
}

const LONGEST_BACK_OFF_MS = 60_000;
/** Some sites answer "too many requests" with a wait of zero. Never take them at their word. */
const SHORTEST_BACK_OFF_MS = 5_000;
const SLOWEST_INTERVAL_MS = 30_000;
/** Share of the extra wait dropped after each good answer, so speed returns slowly. */
const RECOVERY = 0.9;
const LARGEST_BODY_BYTES = 60 * 1024 * 1024;
const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Read Retry-After, which is either seconds or a date. */
function retryAfterMs(header: string | null): number | null {
  if (!header) return null;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  return Number.isFinite(ms) ? Math.max(0, ms) : null;
}

/**
 * An HTTP client that is a good guest.
 *
 * It reads robots.txt before anything else and obeys it, spaces out requests to
 * each site, and backs off when a site says it is busy. It never logs in, never
 * hides who it is, and has no way to get around a refusal.
 *
 * An API that gave us a key is the one exception to robots.txt. That file is for
 * crawlers nobody invited, and the key is an invitation with terms of its own.
 */
export class HttpClient {
  readonly #options: Required<Omit<HttpClientOptions, 'intervals'>> & { intervals: Record<string, number> };
  readonly #agentName: string;
  readonly #robots = new Map<string, Promise<RobotsRules>>();
  readonly #nextTurn = new Map<string, number>();
  /** Extra wait for sites that have complained, on top of the usual interval. */
  readonly #extraWait = new Map<string, number>();

  constructor(options: HttpClientOptions) {
    this.#options = {
      minIntervalMs: 500,
      intervals: {},
      keys: {},
      timeoutMs: 30_000,
      retries: 2,
      fetch: globalThis.fetch,
      sleep: realSleep,
      ...options,
    };
    this.#agentName = options.userAgent.split('/')[0]?.trim() ?? options.userAgent;
  }

  async getJson(url: string): Promise<unknown> {
    return JSON.parse(await this.getText(url)) as unknown;
  }

  async getText(url: string): Promise<string> {
    return (await this.get(url)).body;
  }

  /** Read an address. With the `etag` of an earlier answer, an unchanged page costs almost nothing. */
  async get(url: string, { etag = null }: { etag?: string | null | undefined } = {}): Promise<Answer> {
    const { origin, pathname, search } = new URL(url);
    const rules = this.#keyFor(url) ? ALLOW_ALL : await this.#rulesFor(origin);
    if (!rules.allows(pathname + search)) {
      throw new DisallowedError(`robots.txt on ${new URL(url).host} does not allow ${pathname}`);
    }
    return this.#request(url, rules.crawlDelay, etag);
  }

  #keyFor(url: string): Record<string, string> | undefined {
    const { host, protocol } = new URL(url);
    return protocol === 'https:' ? this.#options.keys[host] : undefined;
  }

  #withKey(url: string): string {
    const signed = new URL(url);
    for (const [name, value] of Object.entries(this.#keyFor(url) ?? {})) signed.searchParams.set(name, value);
    return signed.href;
  }

  #rulesFor(origin: string): Promise<RobotsRules> {
    let rules = this.#robots.get(origin);
    if (!rules) {
      rules = this.#fetchRules(origin);
      this.#robots.set(origin, rules);
    }
    return rules;
  }

  async #fetchRules(origin: string): Promise<RobotsRules> {
    try {
      return parseRobots((await this.#request(`${origin}/robots.txt`, null)).body, this.#agentName);
    } catch (error) {
      // RFC 9309: a missing file allows everything, an unreachable one allows nothing.
      const missing = error instanceof NotFoundError || (error instanceof HttpError && error.status < 500);
      return missing ? ALLOW_ALL : DENY_ALL;
    }
  }

  async #request(url: string, crawlDelay: number | null, etag: string | null = null): Promise<Answer> {
    const { fetch, retries, sleep, timeoutMs, userAgent } = this.#options;
    for (let attempt = 0; ; attempt++) {
      await this.#waitForTurn(url, crawlDelay);
      let backOff: number | null = null;
      try {
        const response = await fetch(this.#withKey(url), {
          headers: {
            'user-agent': userAgent,
            accept: 'application/json, text/xml, text/plain;q=0.9, */*;q=0.5',
            ...(etag ? { 'if-none-match': etag } : {}),
          },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (response.ok) {
          this.#recover(url);
          return { body: await readBody(response, url), etag: response.headers.get('etag') };
        }
        await response.body?.cancel();
        if (response.status === 304) {
          this.#recover(url);
          throw new NotModifiedError(`No change at ${url}`);
        }
        if (response.status === 404 || response.status === 410) throw new NotFoundError(`Nothing at ${url}`);
        const busy = response.status === 429 || response.status >= 500;
        if (busy) backOff = retryAfterMs(response.headers.get('retry-after'));
        if (response.status === 429) this.#slowDown(url, backOff);
        if (!busy || attempt >= retries) throw new HttpError(response.status, url);
      } catch (error) {
        if (
          error instanceof NotFoundError ||
          error instanceof NotModifiedError ||
          error instanceof HttpError
        ) {
          throw error;
        }
        if (attempt >= retries) throw error;
      }
      const wait = Math.max(backOff ?? 0, SHORTEST_BACK_OFF_MS * 2 ** attempt);
      await sleep(Math.min(wait, LONGEST_BACK_OFF_MS));
    }
  }

  /** The name a site's pace is kept under, and its usual interval. */
  #paceOf(url: string): { site: string; interval: number } {
    const { host } = new URL(url);
    const { intervals, minIntervalMs } = this.#options;
    const known = Object.keys(intervals).find((name) => host === name || host.endsWith(`.${name}`));
    return { site: known ?? host, interval: known ? (intervals[known] ?? minIntervalMs) : minIntervalMs };
  }

  /** One complaint slows every later request to the site, and not only the one that was refused. */
  #slowDown(url: string, backOff: number | null): void {
    const { site, interval } = this.#paceOf(url);
    const extra = Math.max((this.#extraWait.get(site) ?? 0) * 2, interval, 1_000);
    this.#extraWait.set(site, Math.min(extra, SLOWEST_INTERVAL_MS));
    const pause = Math.min(Math.max(backOff ?? 0, SHORTEST_BACK_OFF_MS), LONGEST_BACK_OFF_MS);
    this.#nextTurn.set(site, Math.max(this.#nextTurn.get(site) ?? 0, Date.now() + pause));
  }

  #recover(url: string): void {
    const { site } = this.#paceOf(url);
    const extra = this.#extraWait.get(site);
    if (extra) this.#extraWait.set(site, extra < 50 ? 0 : extra * RECOVERY);
  }

  /** Reserve the next free slot for this site, then wait for it. */
  async #waitForTurn(url: string, crawlDelay: number | null): Promise<void> {
    const { site, interval } = this.#paceOf(url);
    const pace = Math.max(interval, (crawlDelay ?? 0) * 1000) + (this.#extraWait.get(site) ?? 0);

    const now = Date.now();
    const turn = Math.max(now, this.#nextTurn.get(site) ?? 0);
    this.#nextTurn.set(site, turn + pace);
    if (turn > now) await this.#options.sleep(turn - now);
  }
}

async function readBody(response: Response, url: string): Promise<string> {
  const announced = Number(response.headers.get('content-length') ?? 0);
  if (announced > LARGEST_BODY_BYTES) {
    await response.body?.cancel();
    throw new Error(`The answer from ${new URL(url).host} is too large (${announced} bytes)`);
  }
  return response.text();
}
