import type { Metadata } from 'next';
import Link from 'next/link';
import { PageIntro, Prose } from '@/components/page-intro';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'About',
  description: 'What Khidki lists, what it leaves out, and how it works.',
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return (
    <>
      <PageIntro title="About">
        <p>
          Khidki is Hindi for window. It gathers the jobs employers publish on their own hiring pages, keeps
          the ones people in India can do, and sends you to the source to apply.
        </p>
      </PageIntro>
      <Prose>
        <h2>What you will find</h2>
        <ul>
          <li>Jobs located in India.</li>
          <li>
            Remote jobs that say India, Asia-Pacific or anyone may apply. When a remote job does not say who
            may apply, it is left out, because many turn out to be for one country only.
          </li>
          <li>When each job was posted, and when it was last seen open.</li>
        </ul>

        <h2>What you will not find</h2>
        <ul>
          <li>Jobs copied from Naukri, LinkedIn, Indeed or other portals. They do not allow it.</li>
          <li>Paid placement. No employer can buy a better position.</li>
          <li>An account to create, or a resume to upload.</li>
          <li>Guesses. If a posting gives no salary or experience, none is shown.</li>
        </ul>

        <h2>Searching</h2>
        <p>
          Short forms work: SDE, BDE, CA, HR and others find the full titles too. So do older city names, such
          as Bangalore. Press <kbd className="rounded border border-line px-1.5 font-sans">/</kbd> on any list
          to start typing.
        </p>

        <h2>Where the jobs come from</h2>
        <p>
          Employers publish openings through hiring systems, and those systems offer them as public feeds.
          Khidki reads the feeds and shows a short extract with a link to the original. The{' '}
          <Link href={'/sources'}>sources page</Link> lists every one, with what its publisher says about
          reuse.
        </p>

        <h2>Open source</h2>
        <p>
          The code is free to read, use and change under the MIT licence
          {site.repository ? (
            <>
              , <a href={site.repository}>on its public repository</a>
            </>
          ) : null}
          . The job postings are not: they belong to the employers who wrote them.
        </p>
        <p>
          If something is wrong or should not be here, see{' '}
          <Link href={'/removal'}>how to have it removed</Link>.
        </p>
      </Prose>
    </>
  );
}
