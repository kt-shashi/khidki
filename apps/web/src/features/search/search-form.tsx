'use client';

import type { Route } from 'next';
import Form from 'next/form';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useTransition, type ReactNode } from 'react';
import { ChevronIcon, SearchIcon } from '@/components/icons';

export interface Option {
  value: string;
  label: string;
}

export interface Choice {
  name: string;
  /** Shown when nothing is chosen, such as "Any field". */
  placeholder: string;
  value: string;
  options: Option[];
}

interface SearchFormProps {
  query: string;
  place: Choice;
  choices: Choice[];
  children?: ReactNode;
}

const HIDDEN_ARROW = 'appearance-none bg-transparent [&>option]:bg-field [&>option]:text-ink';

/**
 * One form holds the whole search, so it also works before scripts load or
 * without them: choosing filters and pressing Search is a plain GET request.
 */
export function SearchForm({ query, place, choices, children }: SearchFormProps) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  /** Leave empty fields out, so that addresses stay short enough to share. */
  const search = () => {
    if (!form.current) return;
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(form.current)) {
      if (typeof value === 'string' && value.trim()) params.set(name, value.trim());
    }
    const text = params.toString();
    startTransition(() => router.push((text ? `/?${text}` : '/') as Route, { scroll: false }));
  };

  useEffect(() => {
    const focusOnSlash = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, select, textarea');
      if (event.key !== '/' || typing || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', focusOnSlash);
    return () => window.removeEventListener('keydown', focusOnSlash);
  }, []);

  return (
    <Form
      ref={form}
      action="/"
      role="search"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        search();
      }}
    >
      <div className="flex flex-wrap items-center rounded-[14px] border border-line bg-field p-1.5 shadow-lift transition-colors focus-within:border-soft sm:flex-nowrap">
        <div className="relative w-full sm:w-auto sm:flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-faint" />
          <input
            ref={input}
            // A new search from a link must replace what was typed before.
            key={query}
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Role, skill or company"
            aria-label="Role, skill or company"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={120}
            className="h-12 w-full bg-transparent pr-3 pl-11 text-[1.06rem] outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        <span aria-hidden="true" className="mx-1 hidden h-7 w-px bg-line sm:block" />
        <label className="relative flex min-w-0 grow basis-40 items-center text-soft transition-colors hover:text-ink sm:grow-0 sm:basis-auto">
          <span className="sr-only">Place</span>
          <select
            key={place.value}
            name={place.name}
            defaultValue={place.value}
            onChange={search}
            className={`${HIDDEN_ARROW} h-12 w-full truncate pr-9 pl-3 outline-offset-[-4px] sm:w-52`}
          >
            <option value="">{place.placeholder}</option>
            {place.options.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <ChevronIcon className="pointer-events-none absolute right-3 size-4" />
        </label>
        <button
          type="submit"
          className={`h-11 rounded-[9px] bg-ink px-6 font-[560] text-wall transition-opacity hover:opacity-85 ${pending ? 'animate-pulse' : ''}`}
        >
          Search
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[0.94rem]">
        {choices.map((choice) => (
          <label
            key={choice.name}
            className={`relative flex items-center rounded-full border transition-colors ${
              choice.value
                ? 'border-ink bg-ink text-wall'
                : 'border-line bg-field text-soft hover:border-faint hover:text-ink'
            }`}
          >
            <span className="sr-only">{choice.placeholder}</span>
            <select
              key={choice.value}
              name={choice.name}
              defaultValue={choice.value}
              onChange={search}
              className={`${HIDDEN_ARROW} [field-sizing:content] h-9 max-w-52 rounded-full pr-8 pl-4`}
            >
              <option value="">{choice.placeholder}</option>
              {choice.options.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronIcon className="pointer-events-none absolute right-2.5 size-4" />
          </label>
        ))}
        {children}
      </div>
    </Form>
  );
}
