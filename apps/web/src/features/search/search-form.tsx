import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { ChevronIcon, SearchIcon } from '@/components/icons';
import { to } from '@/lib/links';
import type { Choice } from './choices';
import { PARAMS } from './filters';

interface SearchFormProps {
  query: string;
  place: Choice;
  choices: Choice[];
  /**
   * Answers a search on the spot. Without it, this is a plain form that opens
   * the search page, and `browser/search-form.ts` adds the small comforts.
   */
  onSearch?: (params: URLSearchParams) => void;
  children?: ComponentChildren;
}

const HIDDEN_ARROW = 'appearance-none bg-transparent [&>option]:bg-field [&>option]:text-ink';

const Options = ({ choice }: { choice: Choice }) => (
  <>
    <option value="">{choice.placeholder}</option>
    {choice.options.map(({ value, label }) => (
      <option key={value} value={value}>
        {label}
      </option>
    ))}
  </>
);

export function SearchForm({ query, place, choices, onSearch, children }: SearchFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Follows the Back button, and leaves half-typed words alone at any other time.
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = query;
  }, [query]);

  const search = () => {
    if (!formRef.current || !onSearch) return;
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(formRef.current)) {
      if (typeof value === 'string' && value.trim()) params.set(name, value.trim());
    }
    onSearch(params);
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
        <label class="relative flex min-w-0 grow basis-40 items-center text-soft transition-colors hover:text-ink sm:grow-0 sm:basis-auto">
          <span class="sr-only">Place</span>
          <select
            name={place.name}
            value={place.value}
            onChange={onChange}
            class={`${HIDDEN_ARROW} h-12 w-full truncate pr-9 pl-3 outline-offset-[-4px] sm:w-52`}
          >
            <Options choice={place} />
          </select>
          <ChevronIcon class="pointer-events-none absolute right-3 size-4" />
        </label>
        <button
          type="submit"
          class="h-11 rounded-[9px] bg-ink px-6 font-[560] text-wall transition-opacity hover:opacity-85"
        >
          Search
        </button>
      </div>

      <div class="mt-4 flex flex-wrap items-center gap-2 text-[0.94rem]">
        {choices.map((choice) => (
          <label
            key={choice.name}
            class={`relative flex items-center rounded-full border transition-colors ${
              choice.value
                ? 'border-ink bg-ink text-wall'
                : 'border-line bg-field text-soft hover:border-faint hover:text-ink'
            }`}
          >
            <span class="sr-only">{choice.placeholder}</span>
            <select
              name={choice.name}
              value={choice.value}
              onChange={onChange}
              class={`${HIDDEN_ARROW} [field-sizing:content] h-9 max-w-52 rounded-full pr-8 pl-4`}
            >
              <Options choice={choice} />
            </select>
            <ChevronIcon class="pointer-events-none absolute right-2.5 size-4" />
          </label>
        ))}
        {children}
      </div>
    </form>
  );
}
