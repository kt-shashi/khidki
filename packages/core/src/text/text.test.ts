import { describe, expect, it } from 'vitest';
import { cleanCompany } from './company.ts';
import { hasContactDetails } from './contact.ts';
import { htmlToBlocks } from './html.ts';
import { slugify } from './slug.ts';
import { cleanTitle } from './title.ts';

describe('htmlToBlocks', () => {
  it('recognises real headings, bold lines and lines ending in a colon', () => {
    const blocks = htmlToBlocks('<h2>Role</h2><p><strong>Skills</strong></p><p>Perks:</p><p>Plain text</p>');
    expect(blocks).toEqual([
      { kind: 'heading', text: 'Role' },
      { kind: 'heading', text: 'Skills' },
      { kind: 'heading', text: 'Perks:' },
      { kind: 'text', text: 'Plain text' },
    ]);
  });

  it('keeps structure in plain text, where line breaks are all there is', () => {
    expect(htmlToBlocks('Responsibilities:\n• Build things\n- Fix things\nThanks')).toEqual([
      { kind: 'heading', text: 'Responsibilities:' },
      { kind: 'item', text: 'Build things' },
      { kind: 'item', text: 'Fix things' },
      { kind: 'text', text: 'Thanks' },
    ]);
  });

  it('drops scripts and decodes entities', () => {
    expect(htmlToBlocks('<p>R&amp;D</p><script>alert(1)</script>')).toEqual([{ kind: 'text', text: 'R&D' }]);
    expect(htmlToBlocks('<p>Filing &amp;amp; tax</p>')).toEqual([{ kind: 'text', text: 'Filing & tax' }]);
  });
});

describe('hasContactDetails', () => {
  it.each([
    'Write to hr@acme.co.in',
    'hr (at) acme (dot) com',
    'Call +91 98765 43210',
    'WhatsApp 9876543210',
  ])('finds "%s"', (text) => expect(hasContactDetails(text)).toBe(true));

  it.each(['Salary ₹12,00,000 - ₹18,00,000', 'From 2023 to 2026', '5+ years @ scale', 'ISO 27001 and 9001'])(
    'leaves "%s" alone',
    (text) => expect(hasContactDetails(text)).toBe(false),
  );
});

describe('cleanTitle', () => {
  it.each([
    ['Associate Engineer - R01575722', 'Associate Engineer'],
    ['Data Analyst (JR-10293)', 'Data Analyst'],
    ['REQ_4417 | Accountant', 'Accountant'],
    ['Engineer - Job ID: 88213', 'Engineer'],
  ])('drops the filing code from "%s"', (title, expected) => expect(cleanTitle(title)).toBe(expected));

  it.each([
    'Head of Sales, 2026',
    'Engineer II',
    'Windows 11 Support',
    'SAP S/4HANA Consultant',
    'Trainee - Batch of 2027',
  ])('leaves "%s" as it is', (title) => expect(cleanTitle(title)).toBe(title));
});

it.each([
  ['Rubrik Job Board', 'Rubrik'],
  ['LILT (Production)', 'LILT'],
  ['Acme | Careers', 'Acme'],
  ['Walmart - Internal', 'Walmart'],
  ['Jobs', 'Jobs'],
  ['Cashfree Payments India Private Limited', 'Cashfree Payments India'],
  ['Plane Software, Inc.', 'Plane Software'],
  ['Production Resource Group', 'Production Resource Group'],
])('names the employer behind "%s"', (name, expected) => {
  expect(cleanCompany(name)).toBe(expected);
});

it('makes readable slugs', () => {
  expect(slugify('Sr. Engineer (R&D) – Bengaluru')).toBe('sr-engineer-r-and-d-bengaluru');
});
