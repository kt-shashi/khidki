import type { Salary } from '@khidki/core/browser';
import { describe, expect, it } from 'vitest';
import {
  dayGroup,
  formatAge,
  formatAgo,
  formatExperience,
  formatPlace,
  formatSalary,
  initialOf,
  plural,
} from './format';

const NOW = new Date('2026-12-30T06:00:00.000Z');
const ago = (hours: number) => new Date(NOW.getTime() - hours * 3_600_000).toISOString();

describe('formatSalary', () => {
  const pay = (min: number | null, max: number | null, currency = 'INR', period: Salary['period'] = 'year') =>
    formatSalary({ min, max, currency, period });

  it.each([
    [pay(1_200_000, 1_800_000), '₹12–18 LPA'],
    [pay(420_000, null), '₹4.2+ LPA'],
    [pay(null, 900_000), 'Up to ₹9 LPA'],
    [pay(8_000_000, 12_000_000), '₹0.8–1.2 Cr'],
    [pay(25_000, null, 'INR', 'month'), '₹25k+ / month'],
    [pay(40_000, 55_000, 'INR', 'month'), '₹40k–55k / month'],
    [pay(1_000_000, 1_000_000), '₹10 LPA'],
    [pay(70_000, 95_000, 'USD'), '$70K–$95K / year'],
    [pay(60, 120, 'USD', 'hour'), '$60–$120 / hour'],
  ])('writes %s', (actual, expected) => expect(actual).toBe(expected));
});

it('takes the initial of a name', () => {
  expect(['Acme', '3M', '(ex)Tern', 'Émile & Co', 'éclair', '***'].map(initialOf)).toEqual([
    'A',
    '3',
    'E',
    'E',
    'E',
    '#',
  ]);
});

it('describes experience, or says nothing when it is not stated', () => {
  const experience = (
    minYears: number | null,
    maxYears: number | null,
    level: 'mid' | 'intern' | 'fresher' | null = 'mid',
  ) => formatExperience({ minYears, maxYears, level });
  expect(experience(3, 5)).toBe('3–5 yrs');
  expect(experience(8, null)).toBe('8+ yrs');
  expect(experience(0, 1, 'fresher')).toBe('Fresher');
  expect(experience(null, null, 'intern')).toBe('Internship');
  expect(experience(null, null, null)).toBeNull();
});

it('names a place for every kind of job', () => {
  expect(formatPlace({ cities: ['pune'], scope: 'india' })).toBe('Pune');
  expect(formatPlace({ cities: ['pune', 'mumbai', 'delhi'], scope: 'india' })).toBe('Pune, Mumbai +1');
  expect(formatPlace({ cities: [], scope: 'remote-india' })).toBe('India');
  expect(formatPlace({ cities: [], scope: 'remote-worldwide' })).toBe('Anywhere');
});

it('writes ages short in lists and long in sentences', () => {
  expect([0.2, 5, 30, 24 * 9, 24 * 100, 24 * 800].map((hours) => formatAge(ago(hours), NOW))).toEqual([
    'now',
    '5h',
    '1d',
    '1w',
    '3mo',
    '2y',
  ]);
  expect(formatAgo(ago(0.2), NOW)).toBe('less than an hour ago');
  expect(formatAgo(ago(30), NOW)).toBe('yesterday');
  expect(formatAgo(ago(24 * 100), NOW)).toBe('3 months ago');
  expect(formatAgo(ago(-5), NOW)).toBe('less than an hour ago');
});

it('groups by the Indian calendar, not by UTC', () => {
  // 01:00 on 30 December in India is still 29 December in UTC.
  expect(dayGroup('2026-12-29T19:30:00.000Z', NOW)).toBe('Today');
  expect(dayGroup('2026-12-29T18:00:00.000Z', NOW)).toBe('Yesterday');
  expect(dayGroup('2026-12-25T06:00:00.000Z', NOW)).toBe('This week');
  expect(dayGroup('2026-12-01T06:00:00.000Z', NOW)).toBe('Earlier');
});

it('counts in Indian digit groups', () => {
  expect(plural(123_456, 'job')).toBe('1,23,456 jobs');
  expect(plural(1, 'company', 'companies')).toBe('1 company');
});
