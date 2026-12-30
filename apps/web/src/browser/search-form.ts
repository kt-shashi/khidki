import { SEARCH_INDEX } from '@/features/search/load-index';
import { to } from '@/lib/links';

/**
 * Small comforts for the search form on fixed pages. It works without them too,
 * as a plain form that opens the search page.
 */
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-plain]')) {
  // Choosing a place or a filter is enough. There is no need to press Search.
  form.addEventListener('change', (event) => {
    if (event.target instanceof HTMLSelectElement) form.requestSubmit();
  });

  // Leave empty fields out, so that addresses stay short enough to share.
  form.addEventListener('formdata', ({ formData }) => {
    for (const [name, value] of [...formData]) {
      if (typeof value === 'string' && !value.trim()) formData.delete(name);
    }
  });

  // Someone about to search will need the jobs, so start fetching them now.
  form.addEventListener(
    'focusin',
    () => {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = to(SEARCH_INDEX);
      document.head.append(link);
    },
    { once: true },
  );
}
