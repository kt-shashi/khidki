/** One search the visitor asked this browser to remember. It is never sent anywhere. */
export interface MySearch {
  path: string;
  label: string;
}

const STORAGE_KEY = 'khidki.search';

/** Storage can hold anything, so it is checked before it becomes a link on a page. */
export function parseMySearch(text: string | null): MySearch | null {
  try {
    const { path, label } = (JSON.parse(text ?? 'null') ?? {}) as Record<string, unknown>;
    const fits =
      typeof path === 'string' && /^\/search\/(?:\?[^#]*)?$/.test(path) && typeof label === 'string';
    return fits ? { path, label } : null;
  } catch {
    return null;
  }
}

export const mySearch = {
  read(): MySearch | null {
    try {
      return parseMySearch(localStorage.getItem(STORAGE_KEY));
    } catch {
      return null;
    }
  },
  write(search: MySearch | null): void {
    try {
      if (search) localStorage.setItem(STORAGE_KEY, JSON.stringify(search));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage is blocked, so nothing can be remembered.
    }
  },
};
