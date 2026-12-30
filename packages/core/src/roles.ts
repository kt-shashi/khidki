/**
 * The kinds of work people look for, more precise than a field: "engineering"
 * holds both the backend developer and the person who designs gearboxes.
 * Plain data, so that a browser can load it too.
 */
export const ROLE_GROUPS = {
  software: {
    label: 'Software',
    roles: {
      backend: 'Backend',
      frontend: 'Frontend',
      fullstack: 'Full stack',
      mobile: 'Android and iOS',
      devops: 'DevOps and cloud',
      qa: 'Testing and QA',
      security: 'Security',
      embedded: 'Embedded and firmware',
      enterprise: 'SAP, Salesforce and ERP',
      it: 'IT and technical support',
      lead: 'Engineering manager',
      software: 'Software, unspecified',
    },
  },
  data: {
    label: 'Data and AI',
    roles: {
      'data-analyst': 'Data analyst',
      'data-engineer': 'Data engineer',
      'data-science': 'Data scientist',
      ai: 'AI and machine learning',
    },
  },
  core: {
    label: 'Other engineering',
    roles: {
      chip: 'Chip and circuit design',
      mechanical: 'Mechanical',
      electrical: 'Electrical',
      civil: 'Civil and architecture',
      core: 'Manufacturing and other',
    },
  },
  product: {
    label: 'Product and projects',
    roles: { product: 'Product manager', project: 'Project manager', analyst: 'Business analyst' },
  },
  design: { label: 'Design', roles: { ux: 'UI, UX and product design', graphic: 'Graphics, video and 3D' } },
  marketing: { label: 'Marketing', roles: { marketing: 'Marketing', content: 'Writing and content' } },
  sales: { label: 'Sales', roles: { sales: 'Sales', presales: 'Pre-sales and solutions' } },
  support: { label: 'Customer support', roles: { service: 'Customer support and success' } },
  finance: { label: 'Finance', roles: { accounts: 'Accounts and tax', finance: 'Finance, risk and audit' } },
  people: { label: 'People and HR', roles: { recruiting: 'Recruiter', hr: 'HR' } },
  operations: {
    label: 'Operations',
    roles: { operations: 'Operations', supply: 'Supply chain and delivery', admin: 'Office and admin' },
  },
  legal: { label: 'Legal', roles: { legal: 'Legal and compliance' } },
  other: {
    label: 'Everything else',
    roles: { health: 'Healthcare', teach: 'Teaching', hospitality: 'Hotels and food', other: 'Other' },
  },
} as const;

type Groups = typeof ROLE_GROUPS;
export type RoleGroup = keyof Groups;
export type Role = { [Group in RoleGroup]: keyof Groups[Group]['roles'] }[RoleGroup];

export const ROLE_GROUP_IDS = Object.keys(ROLE_GROUPS) as RoleGroup[];
export const rolesIn = (group: RoleGroup) => Object.keys(ROLE_GROUPS[group].roles) as Role[];
export const ROLES: readonly Role[] = ROLE_GROUP_IDS.flatMap(rolesIn);

const GROUP_OF = new Map(ROLE_GROUP_IDS.flatMap((group) => rolesIn(group).map((role) => [role, group])));
export const groupOf = (role: Role): RoleGroup => GROUP_OF.get(role) ?? 'other';
export const roleName = (role: Role): string =>
  (ROLE_GROUPS[groupOf(role)].roles as Partial<Record<Role, string>>)[role] ?? role;
