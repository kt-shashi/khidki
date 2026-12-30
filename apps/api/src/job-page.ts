import { Parser } from 'htmlparser2';

export interface JobPage {
  applyUrl: string;
  /** Where to ask whether the job is still open. */
  check: { url: string; find?: string } | null;
}

/** Read the link to apply from a job's own page, the one place that has it. Null when it is not a job's page. */
export function readJobPage(html: string): JobPage | null {
  let applyUrl: string | undefined;
  let check: JobPage['check'] = null;
  const parser = new Parser({
    onopentag(name, attributes) {
      const { href } = attributes;
      if (name === 'apply-panel' && attributes['data-check']) {
        const find = attributes['data-find'];
        check = { url: attributes['data-check'], ...(find ? { find } : {}) };
      }
      if (name === 'a' && 'data-apply' in attributes && href && /^https?:\/\//.test(href)) applyUrl ??= href;
    },
  });
  parser.end(html);
  return applyUrl ? { applyUrl, check } : null;
}
