import {
  findCity,
  type Category,
  type Level,
  type Salary,
  type Scope,
  type WorkMode,
} from '@khidki/core/browser';

const LAKH = 100_000;
const CRORE = 10_000_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const indianNumber = new Intl.NumberFormat('en-IN');
const shortNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

export const formatCount = (count: number) => indianNumber.format(count);

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${formatCount(count)} ${count === 1 ? one : many}`;

/** Join two ends of a range, leaving out a unit both ends share: "12–18 LPA". */
function range(min: string | null, max: string | null, floor: string): string {
  if (min && max) return min === max ? min : `${min}–${max}`;
  return min ? `${min}${floor}` : `Up to ${max ?? ''}`;
}

function formatRupees({ min, max, period }: Salary): string {
  if (period === 'year') {
    const largest = max ?? min ?? 0;
    const [unit, label] = largest >= CRORE ? [CRORE, 'Cr'] : [LAKH, 'LPA'];
    const figure = (amount: number | null) => (amount === null ? null : shortNumber.format(amount / unit));
    const text = range(figure(min), figure(max), '+');
    const rupees = text.startsWith('Up to ') ? text.replace('Up to ', 'Up to ₹') : `₹${text}`;
    return `${rupees} ${label}`;
  }
  const figure = (amount: number | null) => {
    if (amount === null) return null;
    return amount >= 1_000 ? `${shortNumber.format(amount / 1_000)}k` : shortNumber.format(amount);
  };
  const text = range(figure(min), figure(max), '+');
  const rupees = text.startsWith('Up to ') ? text.replace('Up to ', 'Up to ₹') : `₹${text}`;
  return `${rupees} / ${period}`;
}

/** Pay as people in India say it: lakhs a year for rupees, plain figures for the rest. */
export function formatSalary(salary: Salary): string {
  if (salary.currency === 'INR') return formatRupees(salary);
  const money = new Intl.NumberFormat('en', {
    style: 'currency',
    currency: salary.currency,
    notation: salary.period === 'hour' ? 'standard' : 'compact',
    maximumFractionDigits: 0,
  });
  const figure = (amount: number | null) => (amount === null ? null : money.format(amount));
  return `${range(figure(salary.min), figure(salary.max), '+')} / ${salary.period}`;
}

/** Years a posting asks for, or null when it does not say. */
export function formatExperience(job: {
  level: Level | null;
  minYears: number | null;
  maxYears: number | null;
}): string | null {
  if (job.level === 'intern') return 'Internship';
  if (job.level === 'fresher') return 'Fresher';
  if (job.minYears === null) return null;
  return job.maxYears === null ? `${job.minYears}+ yrs` : `${job.minYears}–${job.maxYears} yrs`;
}

const SHOWN_CITIES = 2;

/** Where a job is done. `cities` holds slugs from the gazetteer. */
export function formatPlace(job: { cities: string[]; scope: Scope }): string {
  if (job.scope === 'remote-worldwide') return 'Anywhere';
  if (job.scope === 'remote-apac') return 'Asia-Pacific';
  if (job.cities.length === 0) return 'India';
  const names = job.cities.slice(0, SHOWN_CITIES).map((slug) => findCity(slug)?.name ?? slug);
  const more = job.cities.length - SHOWN_CITIES;
  return names.join(', ') + (more > 0 ? ` +${more}` : '');
}

/** The first letter or digit of a name, for a tile. */
export const initialOf = (name: string) =>
  /[\p{L}\p{N}]/u.exec(name.normalize('NFKD'))?.[0].toUpperCase() ?? '#';

export const MODE_LABELS: Record<WorkMode, string> = {
  onsite: 'In office',
  hybrid: 'Hybrid',
  remote: 'Remote',
};

export const LEVEL_LABELS: Record<Level, string> = {
  intern: 'Internship',
  fresher: 'Fresher',
  mid: '1–4 years',
  senior: '5–7 years',
  lead: '8+ years, or lead',
};

export const CATEGORY_LABELS: Record<Category, string> = {
  engineering: 'Engineering',
  data: 'Data and AI',
  product: 'Product',
  design: 'Design',
  marketing: 'Marketing',
  sales: 'Sales',
  support: 'Customer support',
  finance: 'Finance',
  people: 'People and HR',
  operations: 'Operations',
  legal: 'Legal',
  other: 'Everything else',
};

/** A moment, as stored in the database or as lists carry it. */
type Moment = string | number;
const since = (moment: Moment, now: Date) => Math.max(0, now.getTime() - new Date(moment).getTime());

/** Age at a glance: "2h", "5d", "3w", "4mo". */
export function formatAge(moment: Moment, now: Date): string {
  const age = since(moment, now);
  if (age < HOUR) return 'now';
  if (age < DAY) return `${Math.floor(age / HOUR)}h`;
  const days = Math.floor(age / DAY);
  if (days < 7) return `${days}d`;
  if (days < 60) return `${Math.floor(days / 7)}w`;
  return days < 365 ? `${Math.floor(days / 30)}mo` : `${Math.floor(days / 365)}y`;
}

// Making one of these is slow, and a full build asks for ages over a hundred thousand times.
const words = new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' });

/** Age in words: "2 hours ago", "yesterday". */
export function formatAgo(moment: Moment, now: Date): string {
  const age = since(moment, now);
  if (age < HOUR) return 'less than an hour ago';
  if (age < DAY) return words.format(-Math.floor(age / HOUR), 'hour');
  const days = Math.floor(age / DAY);
  if (days < 14) return words.format(-days, 'day');
  if (days < 60) return words.format(-Math.floor(days / 7), 'week');
  return words.format(-Math.floor(days / 30), 'month');
}

export const isNew = (moment: Moment, now: Date) => since(moment, now) < DAY;

const indianDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

/** The heading a job is listed under when jobs are in date order. */
export function dayGroup(moment: Moment, now: Date): 'Today' | 'Yesterday' | 'This week' | 'Earlier' {
  const day = indianDay.format(new Date(moment));
  if (day >= indianDay.format(now)) return 'Today';
  if (day === indianDay.format(new Date(now.getTime() - DAY))) return 'Yesterday';
  return day > indianDay.format(new Date(now.getTime() - 7 * DAY)) ? 'This week' : 'Earlier';
}
