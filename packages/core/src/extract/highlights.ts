import type { Highlights } from '../job.ts';
import { hasContactDetails } from '../text/contact.ts';
import type { Block } from '../text/html.ts';

/**
 * How much of a posting may be shown.
 *
 * The description belongs to the employer. Khidki shows enough to decide
 * whether to click through, and links to the original for the rest.
 */
export interface ExcerptLimits {
  pointsPerSection: number;
  charactersPerPoint: number;
  charactersInSummary: number;
}

export const DEFAULT_LIMITS: ExcerptLimits = {
  pointsPerSection: 4,
  charactersPerPoint: 180,
  charactersInSummary: 280,
};

type Section = 'duties' | 'requirements' | 'skip' | 'intro';

const DUTIES =
  /what (?:you|you'll|you will|you’ll).{0,12}(?:do|own|build|work on|be doing)|responsibilit|day[- ]to[- ]day|your (?:role|impact|mission)|the (?:role|job|opportunity)\b|role overview|job (?:duties|description|summary)|key (?:areas|deliverables|result)|in this role|you will\b|you'll\b|you’ll\b|about the (?:role|job|position)/i;
const REQUIREMENTS =
  /requirement|qualification|what (?:we|we're|we’re|you).{0,14}(?:look|need|bring|have|expect)|who you are|who we.{0,10}look|about you|must[- ]have|skills|experience|you (?:have|bring|are)|eligibility|looking for|minimum|basic|ideal candidate|good to have|nice to have|preferred|criteria/i;
const SKIP =
  /about (?:us|the (?:company|team|firm|organi[sz]ation))|who we are|benefit|perk|why (?:join|work|you)|what we offer|we offer|equal opportunit|eeo|diversity|inclusion|compensation|salary|how to apply|application|process|privacy|disclaimer|notice|accommodation|life at|our (?:values|culture|mission|story)|location|note/i;

function sectionFor(heading: string): Section {
  if (SKIP.test(heading) && !DUTIES.test(heading)) return 'skip';
  if (REQUIREMENTS.test(heading)) return 'requirements';
  return DUTIES.test(heading) ? 'duties' : 'skip';
}

/** Cut at a sentence or word boundary, and mark the cut. */
export function clip(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const head = text.slice(0, limit);
  const sentenceEnd = head.lastIndexOf('. ');
  if (sentenceEnd > limit * 0.5) return head.slice(0, sentenceEnd + 1);
  return `${head.slice(0, head.lastIndexOf(' ')).replace(/[\s,;:–-]+$/, '')}…`;
}

const SHORTEST_POINT = 15;
const SHORTEST_SUMMARY = 80;

export function readHighlights(blocks: Block[], limits: ExcerptLimits = DEFAULT_LIMITS): Highlights {
  const duties: string[] = [];
  const requirements: string[] = [];
  const paragraphs: { text: string; section: Section }[] = [];
  let section: Section = 'intro';

  for (const block of blocks) {
    if (block.kind === 'heading') {
      section = sectionFor(block.text);
      continue;
    }
    if (hasContactDetails(block.text)) continue;
    if (block.kind === 'text') {
      if (block.text.length >= SHORTEST_SUMMARY) paragraphs.push({ text: block.text, section });
      continue;
    }
    if (section !== 'duties' && section !== 'requirements') continue;
    const list = section === 'duties' ? duties : requirements;
    if (block.text.length >= SHORTEST_POINT && list.length < limits.pointsPerSection) {
      list.push(clip(block.text, limits.charactersPerPoint));
    }
  }

  // Prefer a paragraph about the role over the company's introduction of itself.
  const opening =
    paragraphs.find((paragraph) => paragraph.section === 'duties') ??
    paragraphs.find((paragraph) => paragraph.section === 'intro');
  return {
    summary: opening ? clip(opening.text, limits.charactersInSummary) : null,
    duties,
    requirements,
  };
}
