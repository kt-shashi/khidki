import type { Metadata } from 'next';
import { Contact } from '@/components/contact';
import { PageIntro, Prose } from '@/components/page-intro';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'Khidki has no accounts, cookies, analytics or ads. This is what that means in detail.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <>
      <PageIntro title="Privacy">
        <p>There are no accounts, cookies, analytics or ads here, so there is very little to say.</p>
      </PageIntro>
      <Prose>
        <h2>About you</h2>
        <ul>
          <li>
            Saved jobs, the ones you mark as applied, and your choice of light or dark stay in your browser.
            They are never sent to us. Clearing the site’s data removes them.
          </li>
          <li>
            Searches are part of the page address, as on most sites. Khidki does not record them or link them
            to anyone.
          </li>
          <li>
            The company that hosts this site may keep short technical logs, including IP addresses, to run it
            and to stop attacks.
          </li>
          <li>
            When you follow a link to apply, you leave Khidki. That site can see that you came from here,
            though not what you searched for, and its own privacy policy applies.
          </li>
        </ul>

        <h2>About people named in job postings</h2>
        <p>
          Recruiters sometimes put their own phone number or email address in a posting. Any line holding one
          is dropped before the job is stored. If something personal has slipped through, write to us and it
          will be removed.
        </p>

        <h2>Your rights</h2>
        <p>
          You can ask what is held about you, and have it corrected or erased. The main duties of India’s
          Digital Personal Data Protection Act, 2023 start in May 2027. Khidki is built to hold no personal
          data before or after that.
        </p>

        <h2>Contact</h2>
        <Contact subject="Privacy" />
      </Prose>
    </>
  );
}
