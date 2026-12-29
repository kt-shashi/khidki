'use client';

import { MoonIcon, SunIcon } from './icons';
import { THEME_KEY, type Theme } from './theme';

function currentTheme(): Theme {
  const chosen = document.documentElement.dataset['theme'];
  if (chosen === 'light' || chosen === 'dark') return chosen;
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function switchTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset['theme'] = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be blocked. The choice then lasts until the page is closed.
  }
}

/** Both icons are in the page and the stylesheet shows one, so the server need not know the theme. */
export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={switchTheme}
      aria-label="Switch between light and dark"
      className="-m-2 p-2 text-soft transition-colors hover:text-ink"
    >
      <MoonIcon className="theme-light size-[1.15rem]" />
      <SunIcon className="theme-dark size-[1.15rem]" />
    </button>
  );
}
