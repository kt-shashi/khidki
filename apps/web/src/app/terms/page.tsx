import type { Metadata } from 'next';
import Link from 'next/link';
import { Contact } from '@/components/contact';
import { PageIntro, Prose } from '@/components/page-intro';

export const metadata: Metadata = {
  title: 'Terms',
  description: 'The terms for using Khidki, in plain words.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <>
      <PageIntro title="Terms">
        <p>Khidki is a free index of jobs published elsewhere. Using it means accepting these terms.</p>
      </PageIntro>
      <Prose>
        <h2>What this site is</h2>
        <ul>
          <li>
            It points to jobs that employers and job sites have made public, and links to each original.
          </li>
          <li>
            It is not an employer, a recruiter or a placement agency. It acts for no employer, takes no
            applications or resumes, and charges nobody.
          </li>
          <li>
            It is not connected with the companies it names. Their names are used only to say whose job it is.
          </li>
        </ul>

        <h2>What to check yourself</h2>
        <p>
          Jobs are read by software and can be out of date or wrong. The employer’s own page is what counts.
          Check a job there before you rely on it. We do not vet employers, and cannot promise that a job is
          still open or that you will be hired.
        </p>

        <h2>Who owns what</h2>
        <p>
          Job postings belong to those who wrote them. Khidki shows short extracts so that you can decide
          whether to read the original. The site’s code is open source under the MIT licence, which does not
          cover the postings.
        </p>

        <h2>Fair use of the site</h2>
        <ul>
          <li>
            Do not copy the listings in bulk. Some publishers share them on condition that they go no further.
          </li>
          <li>Do not try to break the site or slow it down for others.</li>
          <li>Do not use it for anything unlawful.</li>
        </ul>

        <h2>Complaints</h2>
        <p>
          Anyone can <Link href={'/removal'}>ask for a listing to be removed</Link>, and that page says how
          quickly it happens. The law of India applies to these terms.
        </p>

        <h2>Contact</h2>
        <Contact subject="Terms" />
      </Prose>
    </>
  );
}
