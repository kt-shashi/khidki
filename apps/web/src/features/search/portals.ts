import { marketName } from '@khidki/core/browser';

interface Portal {
  name: string;
  home: string;
  /** Opens the same search there. Left out where a site's terms restrict links past its front page. */
  search?: (query: string, city: string | null) => string;
}

const words = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Sites that do not let their listings be copied. Khidki sends people there
 * instead. Naukri won a court order over deep links in 2005, and LinkedIn's
 * terms limit them, so those two open at the front page.
 */
export const PORTALS: readonly Portal[] = [
  { name: 'Naukri', home: 'https://www.naukri.com/' },
  { name: 'LinkedIn', home: 'https://www.linkedin.com/jobs/' },
  {
    name: 'Indeed',
    home: 'https://in.indeed.com/',
    search: (query, city) =>
      `https://in.indeed.com/jobs?${new URLSearchParams({ q: query, ...(city ? { l: city } : {}) }).toString()}`,
  },
  {
    name: 'Foundit',
    home: 'https://www.foundit.in/',
    search: (query, city) =>
      `https://www.foundit.in/search/${words(query)}-jobs${city ? `-in-${words(city)}` : ''}`,
  },
  { name: 'Internshala', home: 'https://internshala.com/' },
  { name: 'Apna', home: 'https://apna.co/' },
  { name: 'National Career Service', home: 'https://www.ncs.gov.in/' },
];

export function portalHref(portal: Portal, query: string | undefined, market: string | undefined): string {
  // A region such as "Delhi NCR" means nothing to other sites, so its main city is used.
  const city = market ? marketName(market).replace(/ (?:NCR|region)$/, '') : null;
  return query && portal.search && words(query) ? portal.search(query, city) : portal.home;
}
