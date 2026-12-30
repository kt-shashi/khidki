import { formatAge, formatAgo, isNew } from '@/lib/format';

/**
 * Ages such as "2h" were true when the page was built, which can be hours ago.
 * This brings them up to date. Without scripts, the older wording stays.
 */
export function refreshAges(root: ParentNode, now = new Date()): void {
  for (const time of root.querySelectorAll<HTMLTimeElement>('time[data-age]')) {
    const words = formatAgo(time.dateTime, now);
    if (time.dataset['age'] === 'words') {
      time.textContent = words;
      continue;
    }
    time.textContent = formatAge(time.dateTime, now);
    time.title = `${time.dataset['age'] === 'found' ? 'Found' : 'Posted'} ${words}`;
    time.toggleAttribute('data-new', isNew(time.dateTime, now));
  }
}
