import { describe, expect, it } from 'vitest';
import { ROLES, groupOf, roleName, type Role } from '../roles.ts';
import { readCategory } from './category.ts';
import { readRole } from './role.ts';

const role = (title: string, ...skills: string[]) => readRole(title, skills, readCategory(title));

describe('readRole', () => {
  it.each<[Role, string, string[]?]>([
    ['backend', 'Senior Backend Engineer'],
    ['backend', 'Senior Backend Engineer, AI Platform'],
    ['backend', 'Sr. Java Developer', ['Java', 'Spring']],
    ['backend', 'Python Finance Developer', ['Python']],
    ['frontend', 'Principal UI Engineer'],
    ['fullstack', 'Senior Fullstack Engineer (Java + React.js)'],
    ['mobile', 'Senior Android Engineer'],
    ['devops', 'Site Reliability Engineer'],
    ['qa', 'SDET II', ['Java', 'Selenium']],
    ['security', 'Senior InfoSec Analyst'],
    ['enterprise', 'Senior Salesforce Developer'],
    ['it', 'Technical Support Engineer II', ['Kubernetes', 'Python']],
    ['lead', 'Senior Engineering Manager, Backend'],
    ['data-engineer', 'Data Engineer'],
    ['data-analyst', 'Data Analyst- Finance'],
    ['ai', 'Senior AI Engineer'],
    ['product', 'Product Manager, Data Platform'],
    ['project', 'Senior Technical Program Manager, Data'],
    ['chip', 'Senior Hardware Design Engineer'],
    ['core', 'Production Supervisor'],
    ['ux', 'Senior Product Designer'],
    ['marketing', 'Growth Marketing Manager, Platform (Developer Tools)'],
    ['content', 'Specialist, Content Developer'],
    ['service', 'Customer Success Manager - Growth and Retention'],
    ['accounts', 'Accounts Payable Analyst'],
    ['hr', 'HR Ops Associate - Background Verification'],
    ['sales', 'Junior ASM - AM - QR - Bareily'],
    ['health', 'Affiliate Psychologist - Raipur'],
    ['other', 'Launchpad Fellowship'],
  ])('%s: %s', (expected, title, skills = []) => {
    expect(role(title, ...skills)).toBe(expected);
  });

  it('asks the skills when a title only says that it is software', () => {
    expect(role('Software Engineer II', 'Java', 'Kafka', 'AWS')).toBe('backend');
    expect(role('Software Engineer II', 'React', 'CSS')).toBe('frontend');
    expect(role('Software Engineer II', 'Go', 'React', 'Next.js')).toBe('fullstack');
    expect(role('Software Engineer II', 'Kotlin', 'Android')).toBe('mobile');
    expect(role('Software Engineer II', 'Agile')).toBe('software');
    // An architect or a systems engineer may know the same tools and do other work.
    expect(role('Architect', 'Java', 'Kafka', 'Go')).toBe('software');
    expect(role('Sr Systems Engineer', 'Python', 'REST APIs', 'Go')).toBe('software');
  });

  it('keeps the engineers of factories apart from those of software teams', () => {
    expect(role('Design Engineer II - Interiors (CATIA)')).toBe('mechanical');
    expect(role('Senior Product Design Engineer', 'HTML', 'Figma')).toBe('ux');
    expect(role('Senior Quality Engineer')).toBe('core');
    expect(role('Senior Quality Engineer', 'CI/CD')).toBe('qa');
  });
});

it('has a name and a field for every role', () => {
  expect(new Set(ROLES).size).toBe(ROLES.length);
  for (const each of ROLES) expect(roleName(each)).not.toBe('');
  expect(groupOf('backend')).toBe('software');
  expect(roleName('devops')).toBe('DevOps and cloud');
});
