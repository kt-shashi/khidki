import { CATEGORIES, LEVELS, WORK_MODES, marketName } from '@khidki/core/browser';
import type { JobFilters } from '@khidki/search';
import { CATEGORY_LABELS, LEVEL_LABELS, MODE_LABELS, formatCount } from '@/lib/format';
import { PARAMS, WITHIN_DAYS } from './filters';

interface Option {
  value: string;
  label: string;
  /** How many jobs it leads to, when that may be said. */
  count?: string;
  /** Its colour, by a name from hues.css. */
  hue?: string;
}

export interface Choice {
  name: string;
  /** Shown when nothing is chosen, such as "Any field". */
  placeholder: string;
  value: string;
  options: Option[];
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

const coloured = (options: Option[]) => options.map((option) => ({ ...option, hue: option.value }));

export function choicesFor(filters: JobFilters): Choice[] {
  return [
    {
      name: PARAMS.category,
      placeholder: 'Any field',
      value: filters.category ?? '',
      options: coloured(labelled(CATEGORIES, CATEGORY_LABELS)),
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
      options: coloured(labelled(WORK_MODES, MODE_LABELS)),
    },
    {
      name: PARAMS.postedWithinDays,
      placeholder: 'Any time',
      value: filters.postedWithinDays ? String(filters.postedWithinDays) : '',
      options: labelled(WITHIN_DAYS, WITHIN_LABELS),
    },
  ];
}

/** Places with jobs under the current filters. The chosen one stays, even with none. */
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
      ...(place.jobs > 0 && { count: formatCount(place.jobs) }),
    })),
  };
}
