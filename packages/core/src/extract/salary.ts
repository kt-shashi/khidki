import type { Salary, SalaryPeriod } from '../vocabulary.ts';

const LAKH = 100_000;
const CRORE = 10_000_000;
const NUMBER = String.raw`(?<!\d)(?<!\d[.,])(\d{1,3}(?:,\d{2,3}){1,4}|\d{1,9}(?:\.\d{1,2})?)`;
const TO = String.raw`\s*(?:-|–|—|to)\s*`;
const RUPEE = String.raw`(?:₹|rs\.?|inr)\s*`;

const UNIT = String.raw`(lpa|lakhs?|lacs?|l\b|cr(?:ore)?s?)`;

/**
 * Both patterns capture: first figure, its own unit, second figure, final unit.
 * "12-18 LPA", "₹8 LPA to ₹12 LPA", "80 lakhs - 1.2 Cr"
 */
const LAKHS = new RegExp(
  String.raw`(?:${RUPEE})?${NUMBER}(?:\s*${UNIT})?(?:${TO}(?:${RUPEE})?${NUMBER})?\s*${UNIT}`,
  'i',
);
/** "₹12,00,000 - ₹18,00,000", "INR 40,000 per month" */
const RUPEES = new RegExp(String.raw`${RUPEE}${NUMBER}()(?:${TO}(?:${RUPEE})?${NUMBER})?()`, 'i');
/** "Pay" alone is too common a verb, so it needs a noun or a colon after it. */
const PAY_WORDS =
  /\b(?:salary|ctc|compensation|stipend|package|remuneration|lpa|per annum|pay (?:range|scale|band)|pay\s*:)/i;
const CEILING = /\b(?:up ?to|max(?:imum)?(?: of)?)\s*(?:₹|rs\.?|inr)?\s*$/i;

const toNumber = (text: string | undefined) => (text ? Number(text.replace(/,/g, '')) : null);

function unitValue(unit: string | undefined): number {
  if (!unit) return 1;
  return /^cr/i.test(unit) ? CRORE : LAKH;
}

function readPeriod(context: string, amount: number): SalaryPeriod {
  if (/\b(?:per|a|\/)\s*month\b|\/\s*month|\bmonthly\b|\bp\.?m\.?\b/i.test(context)) return 'month';
  if (/\b(?:per|an|\/)\s*hour\b|\/\s*h(?:ou)?r\b|\bhourly\b/i.test(context)) return 'hour';
  return amount < 1.5 * LAKH ? 'month' : 'year';
}

/**
 * Could this be someone's real pay? Employers type "1" to get past a required
 * field, and "8" when they mean lakhs. Showing nothing beats showing nonsense.
 */
export function isPlausibleSalary(salary: Salary): boolean {
  const low = salary.min ?? salary.max ?? 0;
  const high = salary.max ?? low;
  if (high < low || high > low * 6) return false;
  if (salary.currency === 'INR') {
    if (salary.period === 'year') return low >= LAKH && high <= 10 * CRORE;
    if (salary.period === 'month') return low >= 3_000 && high <= 6 * LAKH;
    return low >= 50 && high <= 20_000;
  }
  return low >= { year: 1_000, month: 100, hour: 1 }[salary.period];
}

function toSalary(match: RegExpExecArray, line: string, period: SalaryPeriod): Salary | null {
  const [, firstFigure, firstUnit, secondFigure, finalUnit] = match;
  const scale = (figure: string | undefined, unit: string | undefined) => {
    const number = toNumber(figure);
    return number === null ? null : Math.round(number * unitValue(unit));
  };
  const first = scale(firstFigure, firstUnit || finalUnit);
  const second = scale(secondFigure, finalUnit);
  if (first === null) return null;

  // "Up to 12 LPA" promises a ceiling and no floor.
  const onlyCeiling = second === null && CEILING.test(line.slice(0, match.index));
  const salary: Salary = {
    min: onlyCeiling ? null : first,
    max: onlyCeiling ? first : second,
    currency: 'INR',
    period,
  };
  return isPlausibleSalary(salary) ? salary : null;
}

/**
 * Find a rupee salary in a posting's text. Only lines that talk about pay are
 * read, because postings also mention revenue, funding and loan sizes.
 */
export function readRupeeSalary(text: string): Salary | null {
  for (const line of text.split('\n')) {
    if (!PAY_WORDS.test(line)) continue;

    const lakhs = LAKHS.exec(line);
    const yearly = lakhs && toSalary(lakhs, line, 'year');
    if (yearly) return yearly;

    const rupees = RUPEES.exec(line);
    const largest = rupees && (toNumber(rupees[3]) ?? toNumber(rupees[1]) ?? 0);
    const stated = rupees && toSalary(rupees, line, readPeriod(line, largest ?? 0));
    if (stated) return stated;
  }
  return null;
}
