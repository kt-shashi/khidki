import type { RawJob, WorkMode } from '@khidki/core';
import { decodeHTML } from 'entities';
import type { z } from 'zod';
import type { Feed } from '../connector.ts';

/**
 * Read a list item by item. One malformed posting is skipped; it must not cost
 * the employer's other jobs their place.
 */
export function readEach<Item>(
  items: unknown[],
  schema: z.ZodType<Item>,
  toJob: (item: Item) => RawJob | null,
): Feed {
  const jobs = items.flatMap((item) => {
    const parsed = schema.safeParse(item);
    const job = parsed.success ? toJob(parsed.data) : null;
    return job ? [job] : [];
  });
  return { size: items.length, jobs };
}

/** Understand "Remote", "remote-first", "OnSite", "In office" and similar labels. */
export function toWorkMode(label: string | null | undefined): WorkMode | null {
  if (!label) return null;
  if (/hybrid/i.test(label)) return 'hybrid';
  if (/remote/i.test(label)) return 'remote';
  return /on-?\s?site|in[- ]office|in[- ]person/i.test(label) ? 'onsite' : null;
}

/** ISO timestamp from seconds, milliseconds, or any date text JavaScript can read. */
export function toIso(date: string | number | null | undefined): string | null {
  if (date == null || date === '') return null;
  const value = typeof date === 'number' && date < 1e11 ? date * 1000 : date;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** The employer's name from the title of its public job page: "Acme Jobs" gives "Acme". */
export function nameFromPage(html: string): string | null {
  const title = decodeHTML(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? '').trim();
  return title.replace(/\s*(?:[-–|]\s*)?(?:jobs|careers|job openings)$/i, '').trim() || null;
}

const ACRONYMS = new Set(['ai', 'hr', 'io', 'it', 'uk', 'us', 'usa']);

/** "acme-robotics" becomes "Acme Robotics", for feeds that never name the employer. */
export function nameFromSlug(slug: string): string {
  return decodeURIComponent(slug)
    .split(/[-_.\s]+/)
    .filter(Boolean)
    .map((word) =>
      ACRONYMS.has(word.toLowerCase()) ? word.toUpperCase() : word[0]?.toUpperCase() + word.slice(1),
    )
    .join(' ');
}
