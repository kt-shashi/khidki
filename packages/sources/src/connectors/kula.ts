import { DomUtils, parseDocument } from 'htmlparser2';
import type { Connector } from '../connector.ts';
import { nameFromSlug, toIso, toWorkMode } from './parsing.ts';

type Node = Parameters<typeof DomUtils.getElementsByTagName>[1];

const all = (name: string, inside: Node) => DomUtils.getElementsByTagName(name, inside, true);

function textOf(name: string, inside: Node): string | null {
  const [element] = DomUtils.getElementsByTagName(name, inside, true, 1);
  return (element && DomUtils.textContent(element).trim()) || null;
}

/** Kula, used mostly by Indian companies, offers every careers page as an RSS feed. */
export const kula: Connector = {
  source: 'kula',
  coverage: 'complete',
  pace: { site: 'careers.kula.ai', intervalMs: 1_000 },

  async read({ board, company }, http, { etag } = {}) {
    const answer = await http.get(`https://careers.kula.ai/${encodeURIComponent(board)}/feed`, { etag });
    const feed = parseDocument(answer.body, { xmlMode: true });
    const items = all('item', feed);
    const employer = company ?? textOf('title', feed) ?? nameFromSlug(board);

    const jobs = items.flatMap((item) => {
      const title = textOf('title', item);
      const link = textOf('link', item);
      if (!title || !link) return [];
      return [
        {
          externalId: textOf('job:referencenumber', item) ?? link,
          title,
          company: employer,
          url: link,
          locations: all('job:location', item).map((at) => ({
            text: ['job:city', 'job:state', 'job:country', 'job:officeName']
              .map((name) => textOf(name, at))
              .filter(Boolean)
              .join(', '),
          })),
          workMode: toWorkMode(textOf('job:workplace', item)),
          department: textOf('category', item),
          employmentType: textOf('job:employmentType', item),
          descriptionHtml: textOf('description', item) ?? '',
          postedAt: toIso(textOf('pubDate', item)),
        },
      ];
    });
    return { size: items.length, jobs, etag: answer.etag };
  },
};
