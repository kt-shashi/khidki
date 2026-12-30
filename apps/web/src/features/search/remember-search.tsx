import { useEffect, useState } from 'preact/hooks';
import { mySearch, type MySearch } from '@/browser/my-search';

/** Keeps one search in this browser. The home page then links straight to it. */
export function RememberSearch(search: MySearch) {
  const [kept, setKept] = useState<string | null>(null);
  useEffect(() => setKept(mySearch.read()?.path ?? null), []);
  const isKept = kept === search.path;
  const toggle = () => {
    mySearch.write(isKept ? null : search);
    setKept(isKept ? null : search.path);
  };
  return (
    <button
      type="button"
      aria-pressed={isKept}
      onClick={toggle}
      class="px-3 py-1.5 text-soft transition-colors hover:text-ink aria-pressed:text-ink"
    >
      {isKept ? 'On your home page' : 'Remember this search'}
    </button>
  );
}
