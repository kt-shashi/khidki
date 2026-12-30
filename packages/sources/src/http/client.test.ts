import { describe, expect, it, vi } from 'vitest';
import { DisallowedError, HttpClient, HttpError, NotFoundError, NotModifiedError } from './client.ts';

type Reply = [status: number, body?: string, headers?: Record<string, string>];

/** A client talking to a pretend internet, with waits recorded and skipped. */
function setUp(replies: Record<string, Reply[]>, options = {}) {
  const waits: number[] = [];
  const seen: string[] = [];
  const fetch = vi.fn((input: string | URL | Request) => {
    const url = input instanceof Request ? input.url : input.toString();
    seen.push(url);
    const queue = replies[url];
    const [status, body = '', headers = {}] = (queue && queue.length > 1 ? queue.shift() : queue?.[0]) ?? [
      404,
    ];
    return Promise.resolve(new Response(status === 304 ? null : body, { status, headers }));
  });
  const client = new HttpClient({
    userAgent: 'job-indexer/0.1',
    minIntervalMs: 0,
    fetch,
    sleep: (ms) => {
      waits.push(ms);
      return Promise.resolve();
    },
    ...options,
  });
  return { client, waits, seen, fetch };
}

describe('HttpClient', () => {
  it('reads robots.txt once per site and says who it is', async () => {
    const { client, seen, fetch } = setUp({ 'https://a.test/jobs': [[200, '{"n":1}']] });
    expect(await client.getJson('https://a.test/jobs')).toEqual({ n: 1 });
    await client.getJson('https://a.test/jobs');
    expect(seen).toEqual(['https://a.test/robots.txt', 'https://a.test/jobs', 'https://a.test/jobs']);
    expect(fetch.mock.calls[1]).toMatchObject([{}, { headers: { 'user-agent': 'job-indexer/0.1' } }]);
  });

  it('never requests an address robots.txt disallows', async () => {
    const { client, seen } = setUp({ 'https://a.test/robots.txt': [[200, 'User-agent: *\nDisallow: /']] });
    await expect(client.getText('https://a.test/jobs')).rejects.toThrow(DisallowedError);
    expect(seen).toEqual(['https://a.test/robots.txt']);
  });

  it('adds a key as the request leaves, and never lets it into an error', async () => {
    const key = { 'api.test': { app_key: 'hush' } };
    const { client, seen } = setUp(
      { 'https://api.test/jobs?page=1&app_key=hush': [[200, '{}']] },
      { keys: key },
    );
    await client.getJson('https://api.test/jobs?page=1');
    const error = await client.getText('https://api.test/gone').catch((reason: unknown) => String(reason));
    expect(error).toContain('https://api.test/gone');
    expect(error).not.toContain('hush');

    // The key is the invitation, so robots.txt is not asked. Other sites are, and never see the key.
    await client.getText('https://other.test/jobs').catch(() => null);
    await client.getText('http://api.test/jobs').catch(() => null);
    expect(seen).toEqual([
      'https://api.test/jobs?page=1&app_key=hush',
      'https://api.test/gone?app_key=hush',
      'https://other.test/robots.txt',
      'https://other.test/jobs',
      'http://api.test/robots.txt',
      'http://api.test/jobs',
    ]);
  });

  it('stays away when robots.txt cannot be read because the site is failing', async () => {
    const { client } = setUp({ 'https://a.test/robots.txt': [[503]], 'https://a.test/jobs': [[200, '']] });
    await expect(client.getText('https://a.test/jobs')).rejects.toThrow(DisallowedError);
  });

  it('waits as long as a busy site asks, then tries again', async () => {
    const { client, waits } = setUp({
      'https://a.test/jobs': [
        [429, '', { 'retry-after': '7' }],
        [200, 'ok'],
      ],
    });
    expect(await client.getText('https://a.test/jobs')).toBe('ok');
    expect(waits).toContain(7_000);
  });

  it('slows down for the whole site when told it is asking too often, even with a wait of zero', async () => {
    const { client, waits } = setUp({
      'https://a.test/jobs': [
        [429, '', { 'retry-after': '0' }],
        [200, 'ok'],
      ],
      'https://a.test/other': [[200, 'ok']],
    });
    await client.getText('https://a.test/jobs');
    expect(waits).toContain(5_000);
    waits.length = 0;
    await client.getText('https://a.test/other');
    expect(Math.max(...waits)).toBeGreaterThan(900);
  });

  it('asks only for changes when it knows the last version', async () => {
    const { client, fetch } = setUp({ 'https://a.test/jobs': [[200, 'v1', { etag: '"1"' }], [304]] });
    const first = await client.get('https://a.test/jobs');
    expect(first).toEqual({ body: 'v1', etag: '"1"' });
    await expect(client.get('https://a.test/jobs', { etag: first.etag })).rejects.toThrow(NotModifiedError);
    expect(fetch.mock.lastCall).toMatchObject([{}, { headers: { 'if-none-match': '"1"' } }]);
  });

  it('gives up after its retries, and at once on a refusal or a missing page', async () => {
    const { client, seen } = setUp({ 'https://a.test/busy': [[500]], 'https://a.test/no': [[403]] });
    await expect(client.getText('https://a.test/busy')).rejects.toThrow(HttpError);
    expect(seen.filter((url) => url.endsWith('/busy'))).toHaveLength(3);
    await expect(client.getText('https://a.test/no')).rejects.toThrow('HTTP 403');
    expect(seen.filter((url) => url.endsWith('/no'))).toHaveLength(1);
    await expect(client.getText('https://a.test/gone')).rejects.toThrow(NotFoundError);
  });

  it('spaces out requests, and more so when the site sets a crawl delay', async () => {
    const { client, waits } = setUp(
      {
        'https://a.test/robots.txt': [[200, 'User-agent: *\nCrawl-delay: 3']],
        'https://a.test/x': [[200, '']],
      },
      { minIntervalMs: 200 },
    );
    await client.getText('https://a.test/x');
    await client.getText('https://a.test/x');
    expect(Math.max(...waits)).toBeGreaterThan(2_500);
  });
});
