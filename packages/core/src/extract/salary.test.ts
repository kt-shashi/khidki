import { expect, it } from 'vitest';
import { isPlausibleSalary, readRupeeSalary } from './salary.ts';

const year = (min: number | null, max: number | null) => ({ min, max, currency: 'INR', period: 'year' });
const month = (min: number, max: number | null) => ({ min, max, currency: 'INR', period: 'month' });

it.each([
  ['Salary: 12-18 LPA', year(1_200_000, 1_800_000)],
  ['CTC: ₹8 LPA to ₹12 LPA', year(800_000, 1_200_000)],
  ['Compensation: INR 25 - 35 lakhs per annum', year(2_500_000, 3_500_000)],
  ['Salary range: ₹12,00,000 - ₹18,00,000 per annum', year(1_200_000, 1_800_000)],
  ['Stipend: Rs. 25,000 per month', month(25_000, null)],
  ['Stipend: Rs.25,000/month', month(25_000, null)],
  ['Pay: ₹40,000 - ₹55,000 / month', month(40_000, 55_000)],
  ['CTC up to 1.2 Cr', year(null, 12_000_000)],
  ['CTC: 80 lakhs - 1.2 Cr', year(8_000_000, 12_000_000)],
  ['Salary up to ₹9 LPA', year(null, 900_000)],
])('reads "%s"', (text, expected) => {
  expect(readRupeeSalary(text)).toEqual(expected);
});

it.each([
  'We raised ₹200 crore from marquee investors.',
  'Manage a loan book of INR 50 lakhs',
  'Salary: competitive',
  'Close sales worth ₹5 lakhs per month',
  'Pay careful attention to 3 lakh rows of data and 90 crore events',
])('ignores "%s"', (text) => {
  expect(readRupeeSalary(text)).toBeNull();
});

it('refuses figures typed only to fill a field', () => {
  const pay = (min: number, max: number, currency = 'INR', period: 'year' | 'month' | 'hour' = 'year') =>
    isPlausibleSalary({ min, max, currency, period });
  expect(pay(1, 1)).toBe(false);
  expect(pay(8, 10)).toBe(false);
  expect(pay(832_544, 971_301, 'INR', 'month')).toBe(false);
  expect(pay(100_000, 999_999, 'USD')).toBe(false);
  expect(pay(1_200_000, 2_400_000)).toBe(true);
  expect(pay(70_000, 95_000, 'USD')).toBe(true);
  expect(pay(20, 60, 'USD', 'hour')).toBe(true);
});
