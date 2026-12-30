import type { JobCard } from '@khidki/core/browser';

/** Goes up when the layout changes, so that a page never reads a file it does not understand. */
export const SEARCH_FILE_VERSION = 4;

/** Values that repeat, kept once each, with a number wherever one is used. */
interface Coded<T extends string = string> {
  values: T[];
  /** One number for each job, or -1 for none. */
  codes: number[];
}

/** The same for jobs that have several values each: `counts` says how many of `codes` belong to each job. */
interface CodedLists {
  values: string[];
  codes: number[];
  counts: number[];
}

/**
 * Every job as columns instead of rows. Like values sit together that way, and
 * the file shrinks to about a third of the size once compressed. It holds facts
 * only: a job's extracts and links are on its own page and nowhere else.
 */
export interface SearchFile {
  version: number;
  /** When the feeds were last read. */
  checkedAt: string | null;
  /** Twelve characters each, one after another. */
  ids: string;
  titles: string[];
  companies: { names: string[]; slugs: string[]; codes: number[] };
  scopes: Coded<JobCard['scope']>;
  workModes: Coded<JobCard['workMode']>;
  roles: Coded<JobCard['role']>;
  levels: Coded<NonNullable<JobCard['level']>>;
  employmentTypes: Coded<NonNullable<JobCard['employmentType']>>;
  credits: Coded<NonNullable<JobCard['credit']>>;
  cities: CodedLists;
  skills: CodedLists;
  /** Years of experience, or -1 when the posting does not say. */
  minYears: number[];
  maxYears: number[];
  /** Few jobs state their pay, so only those are listed: the job's place, and then its pay. */
  salaries: [row: number, ...pay: SalaryColumns][];
  /** The newest listing, and how many minutes before it each job was listed. */
  newest: string;
  ages: number[];
  /** Places of the jobs whose source gives no date. */
  undated: number[];
  /** Places of the jobs that no employer's page vouches for. */
  unverified: number[];
}

type Pay = NonNullable<JobCard['salary']>;
type SalaryColumns = [min: Pay['min'], max: Pay['max'], currency: string, period: Pay['period']];

const ID_LENGTH = 12;
const MINUTE = 60_000;
const NONE = -1;

export function packJobs(jobs: readonly JobCard[], checkedAt: string | null): SearchFile {
  const newest = jobs.reduce((latest, job) => Math.max(latest, job.listedAt), 0);
  const companies = code(jobs.map(({ company }) => company.slug));
  const names = new Map(jobs.map(({ company }) => [company.slug, company.name]));
  return {
    version: SEARCH_FILE_VERSION,
    checkedAt,
    ids: jobs.map(({ id }) => id).join(''),
    titles: jobs.map(({ title }) => title),
    companies: {
      names: companies.values.map((slug) => names.get(slug) ?? slug),
      slugs: companies.values,
      codes: companies.codes,
    },
    scopes: code(jobs.map(({ scope }) => scope)),
    workModes: code(jobs.map(({ workMode }) => workMode)),
    roles: code(jobs.map(({ role }) => role)),
    levels: code(jobs.map(({ level }) => level)),
    employmentTypes: code(jobs.map(({ employmentType }) => employmentType)),
    credits: code(jobs.map(({ credit }) => credit)),
    cities: codeLists(jobs.map(({ cities }) => cities)),
    skills: codeLists(jobs.map(({ skills }) => skills)),
    minYears: jobs.map(({ minYears }) => minYears ?? NONE),
    maxYears: jobs.map(({ maxYears }) => maxYears ?? NONE),
    salaries: jobs.flatMap(({ salary }, row) =>
      salary ? [[row, salary.min, salary.max, salary.currency, salary.period]] : [],
    ),
    newest: new Date(newest).toISOString(),
    ages: jobs.map(({ listedAt }) => Math.round((newest - listedAt) / MINUTE)),
    unverified: jobs.flatMap(({ verified }, row) => (verified ? [] : [row])),
    undated: jobs.flatMap(({ dateIsStated }, row) => (dateIsStated ? [] : [row])),
  };
}

export function unpackJobs(file: SearchFile): JobCard[] {
  if (file.version !== SEARCH_FILE_VERSION) {
    throw new Error(
      `The search file has layout ${file.version}, and this page reads ${SEARCH_FILE_VERSION}.`,
    );
  }
  const newest = Date.parse(file.newest);
  const undated = new Set(file.undated);
  const unverified = new Set(file.unverified);
  const cities = readLists(file.cities);
  const skills = readLists(file.skills);
  const salaries = new Map(
    file.salaries.map(([row, min, max, currency, period]) => [row, { min, max, currency, period }]),
  );
  const years = (value: number | undefined) => (value === undefined || value === NONE ? null : value);

  return file.titles.map((title, row): JobCard => {
    const company = file.companies.codes[row] ?? NONE;
    return {
      id: file.ids.slice(row * ID_LENGTH, (row + 1) * ID_LENGTH),
      title,
      company: { name: file.companies.names[company] ?? '', slug: file.companies.slugs[company] ?? '' },
      scope: read(file.scopes, row) ?? 'india',
      workMode: read(file.workModes, row) ?? 'onsite',
      cities: cities[row] ?? [],
      role: read(file.roles, row) ?? 'other',
      level: read(file.levels, row),
      minYears: years(file.minYears[row]),
      maxYears: years(file.maxYears[row]),
      employmentType: read(file.employmentTypes, row),
      salary: salaries.get(row) ?? null,
      skills: skills[row] ?? [],
      listedAt: newest - (file.ages[row] ?? 0) * MINUTE,
      dateIsStated: !undated.has(row),
      credit: read(file.credits, row),
      verified: !unverified.has(row),
    };
  });
}

/** Hands out numbers in the order values first appear. */
function numbering<T extends string>() {
  const numbers = new Map<T, number>();
  const numberOf = (value: T): number => {
    const known = numbers.get(value);
    if (known !== undefined) return known;
    numbers.set(value, numbers.size);
    return numbers.size - 1;
  };
  return { numberOf, values: () => [...numbers.keys()] };
}

function code<T extends string>(column: (T | null)[]): Coded<T> {
  const { numberOf, values } = numbering<T>();
  const codes = column.map((value) => (value === null ? NONE : numberOf(value)));
  return { values: values(), codes };
}

function read<T extends string>({ values, codes }: Coded<T>, row: number): T | null {
  return values[codes[row] ?? NONE] ?? null;
}

function codeLists(column: string[][]): CodedLists {
  const { numberOf, values } = numbering();
  const codes = column.flat().map(numberOf);
  return { values: values(), codes, counts: column.map((list) => list.length) };
}

function readLists({ values, codes, counts }: CodedLists): string[][] {
  let at = 0;
  return counts.map((count) => {
    const list = codes.slice(at, at + count).map((number) => values[number] ?? '');
    at += count;
    return list;
  });
}
