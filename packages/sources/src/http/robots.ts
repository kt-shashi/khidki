interface Rule {
  allow: boolean;
  pattern: RegExp;
  /** Longer patterns are more specific, and the most specific rule wins. */
  length: number;
}

export interface RobotsRules {
  allows(path: string): boolean;
  /** Seconds the site asks crawlers to wait between requests. */
  crawlDelay: number | null;
}

interface Group {
  agents: string[];
  rules: Rule[];
  crawlDelay: number | null;
}

function toPattern(path: string): RegExp {
  const anchored = path.endsWith('$');
  const body = (anchored ? path.slice(0, -1) : path)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}

function parseGroups(text: string): Group[] {
  const groups: Group[] = [];
  let current: Group | null = null;
  let readingAgents = false;

  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([a-z-]+)\s*:\s*(.*?)\s*(?:#.*)?$/i.exec(line);
    if (!match) continue;
    const field = (match[1] as string).toLowerCase();
    const value = match[2] as string;

    if (field === 'user-agent') {
      if (!current || !readingAgents) {
        current = { agents: [], rules: [], crawlDelay: null };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      readingAgents = true;
      continue;
    }
    readingAgents = false;
    if (!current) continue;
    if (field === 'crawl-delay') current.crawlDelay = Number.parseFloat(value) || null;
    // An empty "Disallow:" blocks nothing.
    if ((field === 'allow' || field === 'disallow') && value) {
      current.rules.push({ allow: field === 'allow', pattern: toPattern(value), length: value.length });
    }
  }
  return groups;
}

/**
 * Read a robots.txt the way RFC 9309 describes: the group naming this crawler
 * applies, or the `*` group when none does. On a tie, "allow" wins.
 */
export function parseRobots(text: string, agent: string): RobotsRules {
  const groups = parseGroups(text);
  const name = agent.toLowerCase();
  const named = groups.filter((group) => group.agents.includes(name));
  const applicable = named.length > 0 ? named : groups.filter((group) => group.agents.includes('*'));
  const rules = applicable.flatMap((group) => group.rules);

  return {
    crawlDelay: applicable.find((group) => group.crawlDelay !== null)?.crawlDelay ?? null,
    allows(path) {
      const winner = rules
        .filter((rule) => rule.pattern.test(path))
        .sort((a, b) => b.length - a.length || Number(b.allow) - Number(a.allow))[0];
      return winner?.allow ?? true;
    },
  };
}

export const ALLOW_ALL: RobotsRules = { crawlDelay: null, allows: () => true };
export const DENY_ALL: RobotsRules = { crawlDelay: null, allows: () => false };
