import { ALLOW_ALL, DENY_ALL, parseRobots, type RobotsRules } from './robots.ts';

/** The address does not exist. For a board, the employer has left this system. */
export class NotFoundError extends Error {
  override name = 'NotFoundError';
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
  timeoutMs?: number;
  retries?: number;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

const LONGEST_BACK_OFF_MS = 60_000;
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
 */
export class HttpClient {
  readonly #options: Required<Omit<HttpClientOptions, 'intervals'>> & { intervals: Record<string, number> };
  readonly #agentName: string;
  readonly #robots = new Map<string, Promise<RobotsRules>>();
  readonly #nextTurn = new Map<string, number>();

  constructor(options: HttpClientOptions) {
    this.#options = {
      minIntervalMs: 500,
      intervals: {},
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
    const { origin, pathname, search } = new URL(url);
    const rules = await this.#rulesFor(origin);
    if (!rules.allows(pathname + search)) {
      throw new DisallowedError(`robots.txt on ${new URL(url).host} does not allow ${pathname}`);
    }
    return this.#request(url, rules.crawlDelay);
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
      return parseRobots(await this.#request(`${origin}/robots.txt`, null), this.#agentName);
    } catch (error) {
      // RFC 9309: a missing file allows everything, an unreachable one allows nothing.
      const missing = error instanceof NotFoundError || (error instanceof HttpError && error.status < 500);
      return missing ? ALLOW_ALL : DENY_ALL;
    }
  }

  async #request(url: string, crawlDelay: number | null): Promise<string> {
    const { fetch, retries, sleep, timeoutMs, userAgent } = this.#options;
    for (let attempt = 0; ; attempt++) {
      await this.#waitForTurn(url, crawlDelay);
      let backOff: number | null = null;
      try {
        const response = await fetch(url, {
          headers: {
            'user-agent': userAgent,
            accept: 'application/json, text/xml, text/plain;q=0.9, */*;q=0.5',
          },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (response.ok) return await readBody(response, url);
        await response.body?.cancel();
        if (response.status === 404 || response.status === 410) throw new NotFoundError(`Nothing at ${url}`);
        const busy = response.status === 429 || response.status >= 500;
        if (!busy || attempt >= retries) throw new HttpError(response.status, url);
        backOff = retryAfterMs(response.headers.get('retry-after'));
      } catch (error) {
        if (error instanceof NotFoundError || error instanceof HttpError) throw error;
        if (attempt >= retries) throw error;
      }
      await sleep(Math.min(backOff ?? 2_000 * 2 ** attempt, LONGEST_BACK_OFF_MS));
    }
  }

  /** Reserve the next free slot for this site, then wait for it. */
  async #waitForTurn(url: string, crawlDelay: number | null): Promise<void> {
    const { host } = new URL(url);
    const { intervals, minIntervalMs, sleep } = this.#options;
    const site = Object.keys(intervals).find((name) => host === name || host.endsWith(`.${name}`));
    const interval = Math.max(site ? (intervals[site] ?? 0) : minIntervalMs, (crawlDelay ?? 0) * 1000);

    const key = site ?? host;
    const now = Date.now();
    const turn = Math.max(now, this.#nextTurn.get(key) ?? 0);
    this.#nextTurn.set(key, turn + interval);
    if (turn > now) await sleep(turn - now);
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
