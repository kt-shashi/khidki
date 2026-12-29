import { decodeHTML } from 'entities';
import { Parser } from 'htmlparser2';

export interface Block {
  kind: 'heading' | 'item' | 'text';
  text: string;
}

// prettier-ignore
const BLOCK_TAGS = new Set([
  'address', 'article', 'blockquote', 'br', 'div', 'dd', 'dl', 'dt', 'figure', 'footer', 'h1', 'h2', 'h3', 'h4',
  'h5', 'h6', 'header', 'hr', 'li', 'main', 'ol', 'p', 'pre', 'section', 'table', 'td', 'tr', 'ul',
]);
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const BOLD_TAGS = new Set(['b', 'strong']);
const HIDDEN_TAGS = new Set(['script', 'style', 'template', 'noscript']);

const BULLET = /^\s*(?:[•●▪◦‣·*]|[-–—](?=\s)|\d{1,2}[.)](?=\s))\s*/;
const LONGEST_HEADING = 90;
/** Real paragraphs are far shorter. This keeps junk, such as an image pasted as text, from slowing everything. */
const LONGEST_BLOCK = 4_000;

/** Collapse whitespace, and drop the invisible characters and stray "&amp;"s that editors leave behind. */
export function tidy(text: string): string {
  return decodeHTML(text)
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Break a description into headings, list items and paragraphs.
 *
 * Employers write headings in many ways: real `<h2>`s, a bold line on its own,
 * or a short line ending in a colon. All three are recognised.
 */
export function htmlToBlocks(html: string): Block[] {
  const blocks: Block[] = [];
  /** Plain-text descriptions carry their structure in line breaks. */
  const plainText = !/<\w/.test(html);
  let buffer = '';
  let boldLength = 0;
  let boldDepth = 0;
  let headingDepth = 0;
  let itemDepth = 0;
  let hiddenDepth = 0;

  const flush = () => {
    const text = tidy(buffer).slice(0, LONGEST_BLOCK);
    const allBold = boldLength > 0 && boldLength >= text.replace(/\s/g, '').length;
    buffer = '';
    boldLength = 0;
    if (!text) return;

    const short = text.length <= LONGEST_HEADING;
    if (headingDepth > 0) blocks.push({ kind: 'heading', text });
    else if (itemDepth > 0) blocks.push({ kind: 'item', text });
    else if (BULLET.test(text)) blocks.push({ kind: 'item', text: text.replace(BULLET, '') });
    else if (short && (allBold || text.endsWith(':'))) blocks.push({ kind: 'heading', text });
    else blocks.push({ kind: 'text', text });
  };

  const parser = new Parser({
    onopentag(name) {
      if (HIDDEN_TAGS.has(name)) hiddenDepth++;
      if (BLOCK_TAGS.has(name)) flush();
      if (HEADING_TAGS.has(name)) headingDepth++;
      if (BOLD_TAGS.has(name)) boldDepth++;
      if (name === 'li') itemDepth++;
    },
    ontext(text) {
      if (hiddenDepth > 0) return;
      // The parser may deliver one sentence in pieces, so a space is only added at a line break.
      text.split('\n').forEach((line, index) => {
        if (index > 0) {
          if (plainText) flush();
          else buffer += ' ';
        }
        buffer += line;
        if (boldDepth > 0) boldLength += line.replace(/\s/g, '').length;
      });
    },
    onclosetag(name) {
      if (BLOCK_TAGS.has(name)) flush();
      if (HIDDEN_TAGS.has(name)) hiddenDepth = Math.max(0, hiddenDepth - 1);
      if (HEADING_TAGS.has(name)) headingDepth = Math.max(0, headingDepth - 1);
      if (BOLD_TAGS.has(name)) boldDepth = Math.max(0, boldDepth - 1);
      if (name === 'li') itemDepth = Math.max(0, itemDepth - 1);
    },
  });
  parser.write(html);
  parser.end();
  flush();
  return blocks;
}

export function blocksToText(blocks: Block[]): string {
  return blocks.map((block) => block.text).join('\n');
}
