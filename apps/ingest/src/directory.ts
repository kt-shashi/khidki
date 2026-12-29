import { SOURCES, type SourceId } from '@khidki/core';
import type { Board } from '@khidki/sources';

/** Split CSV text into rows. Quoted cells may hold commas, line breaks and doubled quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]];
  let cell = '';
  let quoted = false;

  const endCell = () => {
    rows.at(-1)?.push(cell);
    cell = '';
  };
  for (let at = 0; at < text.length; at++) {
    const char = text[at] as string;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[at + 1] === '"') cell += text[++at];
      else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') endCell();
    else if (char === '\n') {
      endCell();
      rows.push([]);
    } else if (char !== '\r') cell += char;
  }
  endCell();
  return rows.filter((row) => row.some(Boolean));
}

const EMPLOYER_SOURCES = new Set<string>(
  SOURCES.filter((source) => source.kind === 'employer').map(({ id }) => id),
);

/** Read a list of employer boards. It needs the columns `ats`, `slug` and `company_name`. */
export function parseDirectory(csv: string): Board[] {
  const [header = [], ...rows] = parseCsv(csv);
  const [ats, slug, name] = ['ats', 'slug', 'company_name'].map((column) => header.indexOf(column)) as [
    number,
    number,
    number,
  ];
  if (ats < 0 || slug < 0) throw new Error('The directory needs the columns "ats" and "slug".');

  return rows.flatMap((row) => {
    const source = row[ats] ?? '';
    const board = row[slug];
    if (!board || !EMPLOYER_SOURCES.has(source)) return [];
    const company = row[name]?.trim();
    return [{ source: source as SourceId, board, ...(company ? { company } : {}) }];
  });
}
