import { describe, expect, it } from 'vitest';
import { readExperience, readLevel } from './experience.ts';

describe('readExperience', () => {
  it.each([
    ['3-5 years of experience in backend development', 3, 5],
    ['Experience: 4 to 7 yrs', 4, 7],
    ['5+ years of experience with Java', 5, null],
    ['Minimum 2 years of relevant experience', 2, null],
    ['8+ years of overall experience.\n3+ years of experience leading teams', 8, null],
    ['0-1 years of experience', 0, 1],
  ])('reads "%s"', (text, minYears, maxYears) => {
    expect(readExperience(text)).toEqual({ minYears, maxYears });
  });

  it.each([
    'Our company has 25 years of experience serving banks.',
    'Founded 10 years ago, we now work with 400 brands.',
    'A 4 year degree in engineering',
    'You will love it here.',
  ])('ignores "%s"', (text) => {
    expect(readExperience(text)).toEqual({ minYears: null, maxYears: null });
  });
});

describe('readLevel', () => {
  const unstated = { minYears: null, maxYears: null };

  it.each([
    ['Software Engineering Intern', 'intern'],
    ['Graduate Engineer Trainee', 'intern'],
    ['Customer Associate - Fresher', 'fresher'],
    ['Senior Data Analyst', 'senior'],
    ['Sr. Accountant', 'senior'],
    ['Staff Engineer', 'lead'],
    ['Engineering Manager', 'lead'],
    ['Account Manager', null],
    ['Software Engineer', null],
  ])('reads "%s" from its title', (title, level) => {
    expect(readLevel(title, null, unstated)).toBe(level);
  });

  it('lets stated years overrule the title', () => {
    expect(readLevel('Senior Engineer', null, { minYears: 3, maxYears: 5 })).toBe('mid');
    expect(readLevel('Engineer', null, { minYears: 6, maxYears: null })).toBe('senior');
    expect(readLevel('Engineer', null, { minYears: 0, maxYears: 2 })).toBe('fresher');
    expect(readLevel('Engineer', null, { minYears: 12, maxYears: null })).toBe('lead');
  });
});
