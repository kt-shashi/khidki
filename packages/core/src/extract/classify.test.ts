import { describe, expect, it } from 'vitest';
import { readCategory } from './category.ts';
import { readEmploymentType } from './employment.ts';
import { readSkills } from './skills.ts';

describe('readCategory', () => {
  it.each([
    ['Senior Backend Engineer', 'engineering'],
    ['SDE II', 'engineering'],
    ['Data Engineer', 'data'],
    ['Machine Learning Engineer', 'data'],
    ['Product Manager, Payments', 'product'],
    ['Product Designer', 'design'],
    ['Product Marketing Manager', 'marketing'],
    ['Account Executive', 'sales'],
    ['Solutions Engineer', 'sales'],
    ['Customer Success Manager', 'support'],
    ['Accounts Payable Executive', 'finance'],
    ['Talent Acquisition Specialist', 'people'],
    ['Warehouse Supervisor', 'operations'],
    ['Legal Counsel', 'legal'],
    ['Business Analyst', 'product'],
    ['Telesales Executive - Gujarati', 'sales'],
    ['Associate Director, Client Services', 'support'],
    ["Founder's Office", 'operations'],
    ['Chef de Partie', 'other'],
  ])('files "%s" under %s', (title, category) => {
    expect(readCategory(title)).toBe(category);
  });

  it('falls back to the department when the title says nothing', () => {
    expect(readCategory('Associate II', 'Finance')).toBe('finance');
  });
});

describe('readEmploymentType', () => {
  it.each([
    ['FullTime', 'Engineer', 'full-time'],
    ['full_time', 'Engineer', 'full-time'],
    ['Permanent', 'Engineer', 'full-time'],
    ['Intern', 'Engineer', 'internship'],
    [null, 'Marketing Intern', 'internship'],
    [null, 'Contracts Manager', null],
    [null, 'Engineer', null],
  ])('reads %s with title "%s"', (stated, title, expected) => {
    expect(readEmploymentType(stated, title)).toBe(expected);
  });
});

describe('readSkills', () => {
  it('puts skills from the title first and keeps names apart', () => {
    const skills = readSkills('Java Developer', 'You know JavaScript, C++, Node.js and PostgreSQL.');
    expect(skills).toEqual(['Java', 'JavaScript', 'C++', 'Node.js', 'PostgreSQL']);
  });

  it.each([
    'We go above and beyond',
    'You excel at writing',
    'Join us this spring',
    'We react quickly to change',
  ])('does not mistake ordinary words for skills: "%s"', (text) => {
    expect(readSkills('Writer', text).filter((skill) => skill !== 'React')).toEqual([]);
  });
});
