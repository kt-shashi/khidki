import { CATEGORIES, LEVELS, WORK_MODES, marketName } from '@khidki/core/browser';
import type { JobFilters } from '@khidki/search';
import { CATEGORY_LABELS, LEVEL_LABELS, MODE_LABELS, formatCount } from '@/lib/format';
import { PARAMS, WITHIN_DAYS } from './filters';

export interface Choice {
  name: string;
  /** Shown when nothing is chosen, such as "Any field". */
  placeholder: string;
  value: string;
  /** `count` says how many jobs an option leads to. */
  options: { value: string; label: string; count?: string }[];
}

/** How many jobs there are in one place. */
export interface PlaceCount {
  market: string;
  jobs: number;
}

const WITHIN_LABELS: Record<number, string> = {
  1: 'Last day',
  3: 'Last 3 days',
  7: 'Last week',
  30: 'Last month',
};

const labelled = <T extends string | number>(values: readonly T[], labels: Record<T, string>) =>
  values.map((value) => ({ value: String(value), label: labels[value] }));

export function choicesFor(filters: JobFilters): Choice[] {
  return [
    {
      name: PARAMS.category,
      placeholder: 'Any field',
      value: filters.category ?? '',
      options: labelled(CATEGORIES, CATEGORY_LABELS),
    },
    {
      name: PARAMS.level,
      placeholder: 'Any experience',
      value: filters.level ?? '',
      options: labelled(LEVELS, LEVEL_LABELS),
    },
    {
      name: PARAMS.workMode,
      placeholder: 'Office or remote',
      value: filters.workMode ?? '',
      options: labelled(WORK_MODES, MODE_LABELS),
    },
    {
      name: PARAMS.postedWithinDays,
      placeholder: 'Any time',
      value: filters.postedWithinDays ? String(filters.postedWithinDays) : '',
      options: labelled(WITHIN_DAYS, WITHIN_LABELS),
    },
  ];
}

/** Places with jobs under the current filters. The chosen one stays, even at zero. */
export function placeChoice(market: string | undefined, counts: readonly PlaceCount[]): Choice {
  const listed = counts.some((place) => place.market === market);
  const places = market && !listed ? [...counts, { market, jobs: 0 }] : counts;
  return {
    name: PARAMS.market,
    placeholder: 'Anywhere in India',
    value: market ?? '',
    options: places.map((place) => ({
      value: place.market,
      label: marketName(place.market),
      count: formatCount(place.jobs),
    })),
  };
}
