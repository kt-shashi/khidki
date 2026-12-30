/** What a hiring system says about one job. Asked by a visitor's browser, and by the local API. */
export type Answer = 'open' | 'closed' | 'unknown';

const PATIENCE_MS = 6_000;

/**
 * Ask whether a job is still open. Only a clear "no such job" counts as closed:
 * a slow or strange answer must not take a real job away.
 */
export async function askWhetherOpen(url: string, find?: string, ask: typeof fetch = fetch): Promise<Answer> {
  try {
    const response = await ask(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(PATIENCE_MS),
    });
    if (response.status === 404 || response.status === 410) return 'closed';
    if (!response.ok) return 'unknown';
    if (!find) return 'open';
    const text = await response.text();
    // An answer that is no list at all says nothing about the job.
    if (!/^\s*[{[]/.test(text)) return 'unknown';
    return text.includes(find) ? 'open' : 'closed';
  } catch {
    return 'unknown';
  }
}
