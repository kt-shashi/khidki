import type { Role } from '@khidki/core/browser';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { SearchIcon } from '@/components/icons';
import { to } from '@/lib/links';
import type { Choice } from './choices';
import { Dropdown } from './dropdown';
import { PARAMS } from '@khidki/search';
import { readForm, watchQuery } from './live-query';
import { RolePicker } from './role-picker';
import { UnverifiedSwitch } from './unverified-switch';

interface SearchFormProps {
  query: string;
  place: Choice;
  choices: Choice[];
  roles?: readonly Role[] | undefined;
  without?: string | undefined;
  roleCounts: ReadonlyMap<Role, number>;
  /** Whether unverified jobs are shown, and how many there are. */
  unverified: { on: boolean; count: number };
  /**
   * Answers a search on the spot. Without it, this is a plain form that opens
   * the search page, and `browser/search-form.ts` adds the small comforts.
   */
  onSearch?: (params: URLSearchParams, typing?: boolean) => void;
  children?: ComponentChildren;
}

export function SearchForm({
  query,
  place,
  choices,
  roles = [],
  without = '',
  roleCounts,
  unverified,
  onSearch,
  children,
}: SearchFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const input = inputRef.current;
    const form = formRef.current;
    if (!input || !form || !onSearch) return;
    // Preserve trailing spaces and the caret when reflecting our own edits.
    if (input.value.trim() !== query) input.value = query;
    return watchQuery(input, () => onSearch(readForm(form), true));
  }, [query, onSearch]);

  const search = () => {
    if (formRef.current) onSearch?.(readForm(formRef.current));
  };
  const live = onSearch
    ? {
        onSubmit: (event: Event) => {
          event.preventDefault();
          search();
        },
      }
    : { 'data-plain': true };
  const onChange = onSearch && search;

  return (
    <form ref={formRef} action={to('/search/')} method="get" role="search" {...live}>
      <div class="flex flex-wrap items-center rounded-[14px] border border-line bg-field p-1.5 shadow-lift transition-colors focus-within:border-soft sm:flex-nowrap">
        <div class="relative w-full sm:w-auto sm:flex-1">
          <SearchIcon class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-faint" />
          <input
            ref={inputRef}
            name={PARAMS.query}
            type="search"
            defaultValue={query}
            placeholder="Role, skill or company"
            aria-label="Role, skill or company"
            autocomplete="off"
            enterkeyhint="search"
            maxLength={120}
            class="h-12 w-full bg-transparent pr-3 pl-11 text-[1.06rem] outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <span aria-hidden="true" class="mx-1 hidden h-7 w-px bg-line sm:block" />
        <Dropdown choice={place} label="Place" look="bar" onChange={onChange} />
        <button
          type="submit"
          class="h-11 rounded-[9px] bg-lamp px-6 font-[560] text-on-lamp transition-[filter] hover:brightness-108"
        >
          Search
        </button>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2 text-[0.94rem]">
        <RolePicker chosen={roles} without={without} counts={roleCounts} onChange={onChange} />
        {choices.map((choice) => (
          <Dropdown
            key={choice.name}
            choice={choice}
            label={choice.placeholder}
            look="pill"
            onChange={onChange}
          />
        ))}
        <UnverifiedSwitch {...unverified} onChange={onChange} />
        {children}
      </div>
    </form>
  );
}
