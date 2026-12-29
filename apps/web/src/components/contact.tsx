import { site } from '@/lib/site';

/** Who answers for this copy of the site. Shows plainly when nobody has been named yet. */
export function Contact({ subject, body }: { subject?: string; body?: string }) {
  if (!site.contactEmail || !site.operator) {
    return (
      <p className="rounded-[14px] border border-line bg-field px-5 py-4">
        The operator of this copy of Khidki has not published a contact yet. If you are the operator, set
        OPERATOR_NAME and CONTACT_EMAIL before making the site public.
      </p>
    );
  }
  const query = new URLSearchParams({ ...(subject ? { subject } : {}), ...(body ? { body } : {}) })
    .toString()
    .replaceAll('+', '%20');
  return (
    <p className="rounded-[14px] border border-line bg-field px-5 py-4">
      {site.operator}
      <br />
      <a href={`mailto:${site.contactEmail}${query ? `?${query}` : ''}`}>{site.contactEmail}</a>
    </p>
  );
}
