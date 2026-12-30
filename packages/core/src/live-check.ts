/**
 * How a visitor's own browser can ask a hiring system whether a job is still
 * open. These systems answer anyone, from any site, without a key. The others
 * do not, and their jobs rely on the last read of the feed.
 */
export interface LiveCheck {
  /** Answers 404 once the job is gone. */
  url: string;
  /** Set when the answer lists a whole board: the job is open while this is in it. */
  find?: string;
}

const CHECKS: Partial<Record<string, (board: string, id: string) => LiveCheck>> = {
  greenhouse: (board, id) => ({ url: `https://boards-api.greenhouse.io/v1/boards/${board}/jobs/${id}` }),
  lever: (board, id) => ({ url: `https://api.lever.co/v0/postings/${board}/${id}?mode=json` }),
  ashby: (board, id) => ({ url: `https://api.ashbyhq.com/posting-api/job-board/${board}`, find: id }),
  workable: (board, id) => ({
    url: `https://apply.workable.com/api/v1/widget/accounts/${board}`,
    find: id,
  }),
};

/** The only outside addresses a page may talk to. */
export const LIVE_CHECK_ORIGINS: readonly string[] = Object.values(CHECKS).map(
  (check) => new URL(check?.('x', 'x').url ?? '').origin,
);

export function liveCheckFor(job: { source: string; board: string; externalId: string }): LiveCheck | null {
  return CHECKS[job.source]?.(encodeURIComponent(job.board), encodeURIComponent(job.externalId)) ?? null;
}
