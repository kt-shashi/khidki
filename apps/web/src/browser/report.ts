import { jobSlugIn } from '@/features/jobs/job-path';
import { to } from '@/lib/links';

/** Someone came here from a job's page: say which job, and put it into the email they are about to write. */
const slug = new URLSearchParams(location.search).get('job') ?? '';
const note = document.querySelector<HTMLElement>('[data-report]');
const contact = document.querySelector<HTMLAnchorElement>('a[data-contact]');

// Anyone can write a link to this page, so only something shaped like a job's address is repeated.
if (note && jobSlugIn(`/jobs/${slug}/`)) {
  const address = new URL(to(`/jobs/${slug}/`), location.href).href;
  note.querySelector('a')?.setAttribute('href', address);
  note.hidden = !contact;
  if (contact) {
    const subject = encodeURIComponent('Listing on Khidki');
    const body = encodeURIComponent(
      `About this listing: ${address}\n\nWhat is wrong, or what should be removed:\n`,
    );
    contact.href = `${contact.href.split('?')[0]}?subject=${subject}&body=${body}`;
  }
}
