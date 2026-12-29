import type { Salary } from '@khidki/core';
import { z } from 'zod';
import type { Connector } from '../connector.ts';
import { nameFromSlug, readEach, toIso } from './parsing.ts';

/** Recruitee sends some numbers as text. */
const amount = z.coerce.number().nullish();
const offerSchema = z.object({
  id: z.number(),
  title: z.string(),
  careers_url: z.string(),
  careers_apply_url: z.string().nullish(),
  company_name: z.string().nullish(),
  location: z.string().nullish(),
  country_code: z.string().nullish(),
  locations: z
    .array(
      z.object({
        name: z.string().nullish(),
        city: z.string().nullish(),
        state: z.string().nullish(),
        country: z.string().nullish(),
      }),
    )
    .nullish(),
  remote: z.boolean().nullish(),
  hybrid: z.boolean().nullish(),
  on_site: z.boolean().nullish(),
  department: z.string().nullish(),
  employment_type_code: z.string().nullish(),
  salary: z
    .object({ min: amount, max: amount, period: z.string().nullish(), currency: z.string().nullish() })
    .nullish(),
  description: z.string().nullish(),
  requirements: z.string().nullish(),
  published_at: z.string().nullish(),
});
type Offer = z.infer<typeof offerSchema>;

function salaryOf(salary: Offer['salary']): Salary | null {
  if (!salary?.currency || !(salary.min || salary.max)) return null;
  const period = salary.period === 'hour' || salary.period === 'month' ? salary.period : 'year';
  return { min: salary.min || null, max: salary.max || null, currency: salary.currency, period };
}

function workModeOf(offer: Offer) {
  if (offer.hybrid) return 'hybrid';
  if (offer.remote) return 'remote';
  return offer.on_site ? 'onsite' : null;
}

export const recruitee: Connector = {
  source: 'recruitee',
  coverage: 'complete',
  pace: { site: 'recruitee.com', intervalMs: 350 },

  async read({ board, company }, http) {
    const url = `https://${encodeURIComponent(board)}.recruitee.com/api/offers/`;
    const { offers } = z.object({ offers: z.array(z.unknown()) }).parse(await http.getJson(url));

    return readEach(offers, offerSchema, (offer) => ({
      externalId: String(offer.id),
      title: offer.title,
      company: company ?? offer.company_name ?? nameFromSlug(board),
      url: offer.careers_url,
      applyUrl: offer.careers_apply_url,
      locations: offer.locations?.length
        ? offer.locations.map((at) => ({
            text: [at.city ?? at.name, at.state, at.country].filter(Boolean).join(', '),
          }))
        : [{ text: offer.location ?? '', country: offer.country_code }],
      workMode: workModeOf(offer),
      department: offer.department,
      employmentType: offer.employment_type_code,
      salary: salaryOf(offer.salary),
      descriptionHtml: `${offer.description ?? ''}<h3>Requirements</h3>${offer.requirements ?? ''}`,
      postedAt: toIso(offer.published_at?.replace(' UTC', 'Z').replace(' ', 'T')),
    }));
  },
};
