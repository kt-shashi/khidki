import { refreshAges } from './ages';
import './saving';

/** Everything that every page does once it has loaded. */

refreshAges(document);

document.querySelector('[data-theme-switch]')?.addEventListener('click', () => {
  const page = document.documentElement;
  const chosen = page.dataset['theme'];
  const dark = chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  page.dataset['theme'] = next;
  try {
    localStorage.setItem('khidki.theme', next);
  } catch {
    // Storage is blocked. The choice then lasts until the page is closed.
  }
});

// "/" jumps to the search box, as on many sites.
document.addEventListener('keydown', (event) => {
  const typing = event.target instanceof HTMLElement && event.target.closest('input, select, textarea');
  if (event.key !== '/' || typing || event.metaKey || event.ctrlKey || event.altKey) return;
  const box = document.querySelector<HTMLInputElement>('input[type="search"]');
  if (!box) return;
  event.preventDefault();
  box.focus();
});
