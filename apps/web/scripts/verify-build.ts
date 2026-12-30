import { readFile, readdir, stat } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { unpackJobs, type SearchFile } from '@khidki/search';

/**
 * Looks over a finished build before it goes online: every link inside the site
 * must lead somewhere, every job in the search must have a page, and the whole
 * must fit the limits of GitHub Pages.
 */

const DIST = resolve(import.meta.dirname, '../dist');
/** GitHub Pages stops at 1 GB. Stopping earlier leaves time to act. */
const MOST_BYTES = 900_000_000;
const READ_AT_ONCE = 64;
const SHOWN_PROBLEMS = 20;

async function eachWithLimit<T>(items: Iterable<T>, limit: number, work: (item: T) => Promise<void>) {
  const queue = items[Symbol.iterator]();
  const lane = async () => {
    for (let next = queue.next(); !next.done; next = queue.next()) await work(next.value);
  };
  await Promise.all(Array.from({ length: limit }, lane));
}

const entries = await readdir(DIST, { recursive: true, withFileTypes: true });
const files = new Set(
  entries
    .filter((entry) => entry.isFile())
    .map((entry) => relative(DIST, join(entry.parentPath, entry.name)).split(sep).join('/')),
);
const problems: string[] = [];

// The site may sit in a folder, such as /khidki. Its own pages say which.
const home = await readFile(join(DIST, 'index.html'), 'utf8');
const base = new URL(/<link rel="canonical" href="([^"]+)"/.exec(home)?.[1] ?? 'http://x/').pathname;

/** The file a link opens, by the same rules as GitHub Pages. */
function fileFor(address: string): string {
  const path = decodeURI(address.slice(base.length).replace(/[?#].*$/, ''));
  return path === '' || path.endsWith('/') ? `${path}index.html` : path;
}

let bytes = 0;
let links = 0;
await eachWithLimit(files, READ_AT_ONCE, async (file) => {
  const path = join(DIST, file);
  if (!file.endsWith('.html')) {
    bytes += (await stat(path)).size;
    return;
  }
  const html = await readFile(path, 'utf8');
  bytes += Buffer.byteLength(html);
  if (!/<title>[^<]+<\/title>/.test(html)) problems.push(`${file} has no title`);
  for (const [, address = ''] of html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)) {
    links++;
    if (!address.startsWith(base)) problems.push(`${file} links outside the site's folder: ${address}`);
    else if (!files.has(fileFor(address))) problems.push(`${file} has a broken link: ${address}`);
  }
});

const index = JSON.parse(await readFile(join(DIST, 'search-index.json'), 'utf8')) as SearchFile;
const jobs = unpackJobs(index);
const pages = new Set(
  [...files].flatMap((file) => /^jobs\/.*?([0-9a-f]{12})\/index\.html$/.exec(file)?.[1] ?? []),
);
for (const { id, title } of jobs)
  if (!pages.has(id)) problems.push(`The search lists "${title}" without a page`);
if (bytes > MOST_BYTES)
  problems.push(`The site takes ${Math.round(bytes / 1e6)} MB, too close to the limit of 1,000`);

const count = new Intl.NumberFormat('en-IN');
console.log(
  `${count.format(files.size)} files, ${count.format(Math.round(bytes / 1e6))} MB, ` +
    `${count.format(jobs.length)} jobs, ${count.format(links)} links checked.`,
);
if (problems.length > 0) {
  console.error(`\n${count.format(problems.length)} problems:`);
  for (const problem of problems.slice(0, SHOWN_PROBLEMS)) console.error(`  ${problem}`);
  process.exitCode = 1;
}
