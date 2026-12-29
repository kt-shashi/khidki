import type { Metadata, Route } from 'next';
import Link from 'next/link';
import { Contact } from '@/components/contact';
import { PageIntro, Prose } from '@/components/page-intro';
import { jobHref } from '@/features/jobs/job-href';
import { data } from '@/lib/database';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Remove a listing',
  description: 'How employers, rights holders and anyone else can have a listing corrected or removed.',
  alternates: { canonical: '/removal' },
};

export default async function RemovalPage({ searchParams }: PageProps<'/removal'>) {
  const { job: id } = await searchParams;
  const job = typeof id === 'string' && /^[0-9a-f]{12}$/.test(id) ? data().search.find(id) : null;
  const address = job ? `${site.url}${jobHref(job)}` : null;

  return (
    <>
      <PageIntro title="Remove a listing">
        <p>
          Employers and job sites can ask for one job, a whole company or an entire source to be left out. No
          reason is needed.
        </p>
      </PageIntro>
      <Prose>
        {job && (
          <p className="mb-6">
            You came from{' '}
            <Link href={jobHref(job) as Route}>
              {job.title} at {job.company.name}
            </Link>
            . The email link below already mentions it.
          </p>
        )}
        <Contact
          {...(job && address
            ? {
                subject: `Listing: ${job.title}`,
                body: `About this listing: ${address}\n\nWhat is wrong, or what should be removed:\n`,
              }
            : { subject: 'Listing on Khidki' })}
        />

        <h2>What to send</h2>
        <ul>
          <li>The address of the listing, or the name of the company or site.</li>
          <li>What should change.</li>
          <li>For a copyright complaint: the work it concerns, and that you own it or act for its owner.</li>
        </ul>

        <h2>How long it takes</h2>
        <ul>
          <li>You get a first reply within 24 hours.</li>
          <li>Copyright complaints are acted on within 36 hours.</li>
          <li>Orders from a court or an authorised government agency are acted on within 3 hours.</li>
          <li>Everything else is settled within 7 days.</li>
        </ul>
        <p>What is removed stays removed. Later reads of the same feed do not bring it back.</p>

        <h2>If a job looks like a scam</h2>
        <p>
          Never pay for an interview, training, a laptop or an offer letter. Report the listing here, and
          report the fraud on the government’s <a href="https://www.cybercrime.gov.in/">cybercrime portal</a>{' '}
          or by calling 1930.
        </p>
      </Prose>
    </>
  );
}
