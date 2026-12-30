import { packJobs } from '@khidki/search';
import type { APIRoute } from 'astro';
import { checkedAt, jobs } from '@/build/catalogue';

/** What the search page reads. Facts only: see `SearchFile`. */
export const GET: APIRoute = () => new Response(JSON.stringify(packJobs(jobs, checkedAt)));
