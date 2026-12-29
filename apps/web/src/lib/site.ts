import 'server-only';
import { z } from 'zod';

const settings = z
  .object({
    SITE_URL: z.url().default('http://localhost:3000'),
    REPOSITORY_URL: z.url().optional(),
    OPERATOR_NAME: z.string().min(1).optional(),
    CONTACT_EMAIL: z.email().optional(),
  })
  // An empty line in .env means "not set".
  .parse(Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== '')));

export const site = {
  name: 'Khidki',
  description:
    "India's openings, in one window. Jobs in India and remote jobs open to India, each linked to its source. No account needed.",
  url: settings.SITE_URL.replace(/\/$/, ''),
  repository: settings.REPOSITORY_URL ?? null,
  /** Who runs this copy of the site. The legal pages need both before launch. */
  operator: settings.OPERATOR_NAME ?? null,
  contactEmail: settings.CONTACT_EMAIL ?? null,
};
