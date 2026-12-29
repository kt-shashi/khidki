/** Both patterns start at a boundary and have a longest length, so that no text can make them crawl. */
const EMAIL =
  /(?<![\w.+-])[\w.+-]{1,64}\s?(?:@|\(at\)|\[at\])\s?[\w-]+(?:\s?(?:\.|\(dot\)|\[dot\])\s?[a-z]{2,})+/i;
const NUMBER_RUN = /(?<![\d(.-])\+?\d[\d\s().-]{8,20}\d(?!\d)/g;

/**
 * True when text holds an email address or a phone number.
 *
 * Recruiters sometimes put their own contact details in a posting. Those are
 * personal data, so any line carrying them is dropped rather than stored.
 */
export function hasContactDetails(text: string): boolean {
  if (EMAIL.test(text)) return true;
  return [...text.matchAll(NUMBER_RUN)].some(([run]) => {
    const digits = run.replace(/\D/g, '').length;
    return digits >= 10 && digits <= 13;
  });
}
