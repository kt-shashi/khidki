import { describe, expect, it, vi } from 'vitest';
import { squeeze } from '@/build/squeeze';
import source from './first-paint.js?raw';

/** Run the script as a page would, at a given moment and with a given choice of theme. */
function paint(at: string, theme: string | null | Error = null) {
  const style = new Map<string, number>();
  const page = {
    dataset: {} as Record<string, string>,
    style: { setProperty: (name: string, value: number) => style.set(name, value) },
  };
  const localStorage = {
    getItem: () => {
      if (theme instanceof Error) throw theme;
      return theme;
    },
  };
  vi.useFakeTimers({ now: new Date(at) });
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call -- the page runs it as text too
  new Function('document', 'localStorage', squeeze(source))({ documentElement: page }, localStorage);
  vi.useRealTimers();
  return { theme: page.dataset['theme'], slant: style.get('--slant'), strength: style.get('--daylight') };
}

describe('the window light', () => {
  it('is steep at noon in India and slanted at the ends of the day', () => {
    const noon = paint('2026-12-30T07:00:00Z');
    const morning = paint('2026-12-30T01:00:00Z');
    const evening = paint('2026-12-30T13:00:00Z');
    expect(noon.slant).toBe(-14);
    expect(morning.slant).toBeLessThan(-26);
    expect(evening.slant).toBeLessThan(-26);
  });

  it('is dimmer at night', () => {
    expect(paint('2026-12-30T20:00:00Z')).toMatchObject({ slant: -26, strength: 0.8 });
  });
});

describe('the theme', () => {
  it('follows an earlier choice', () => {
    expect(paint('2026-12-30T07:00:00Z', 'dark').theme).toBe('dark');
  });

  it('is left to the system without one, or when storage is odd or blocked', () => {
    for (const stored of [null, 'purple', new Error('blocked')]) {
      expect(paint('2026-12-30T07:00:00Z', stored).theme).toBeUndefined();
    }
  });
});
