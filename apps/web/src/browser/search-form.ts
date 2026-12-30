import { groupOf, type Role } from '@khidki/core/browser';
import { FIELD, PARAMS } from '@/features/search/filters';
import { SEARCH_INDEX } from '@/features/search/load-index';
import { followField } from '@/features/search/role-boxes';
import { to } from '@/lib/links';
import { mySearch } from './my-search';

/**
 * Small comforts for the search form on fixed pages. It works without them too,
 * as a plain form that opens the search page.
 */
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-plain]')) {
  // Choosing a place or a filter is enough. There is no need to press Search.
  form.addEventListener('change', (event) => {
    const { target } = event;
    const isSwitch = target instanceof HTMLInputElement && target.name === PARAMS.unverified;
    if (target instanceof HTMLSelectElement || isSwitch) form.requestSubmit();
    else followField(target);
  });

  // Several roles can be ticked in one go, so the search waits until their list closes.
  let before = '';
  const roles = form.querySelector<HTMLElement>('[popover]');
  const chosen = () =>
    [...(roles?.querySelectorAll('input') ?? [])]
      .map((box) => (box.type === 'checkbox' ? box.checked : box.value))
      .join();
  roles?.addEventListener('toggle', (event) => {
    if (event.newState === 'open') before = chosen();
    else if (chosen() !== before) form.requestSubmit();
  });

  // Leave empty fields out, so that addresses stay short enough to share. A ticked field stands for its roles.
  form.addEventListener('formdata', ({ formData }) => {
    const fields = formData.getAll(FIELD);
    const roles = formData.getAll(PARAMS.roles) as Role[];
    formData.delete(PARAMS.roles);
    for (const role of roles) if (!fields.includes(groupOf(role))) formData.append(PARAMS.roles, role);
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

// A search kept earlier is one click away.
const kept = mySearch.read();
const link = document.querySelector<HTMLAnchorElement>('[data-my-search]');
if (kept && link) {
  link.href = to(kept.path as `/${string}`);
  link.textContent = `Your search: ${kept.label}`;
  link.hidden = false;
}
