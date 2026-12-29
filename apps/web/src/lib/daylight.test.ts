import { expect, it } from 'vitest';
import { daylightAt } from './daylight';

const at = (indianTime: string) => daylightAt(new Date(`2026-12-30T${indianTime}:00+05:30`));

it('leans the light at either end of the day and stands it up at noon', () => {
  const [morning, noon, evening] = [at('06:30'), at('12:30'), at('18:30')];
  expect(Math.abs(noon.slant)).toBeLessThan(Math.abs(morning.slant));
  expect(Math.abs(noon.slant)).toBeLessThan(Math.abs(evening.slant));
  for (const hour of [0, 6, 12, 18, 23]) {
    const { slant, strength } = at(`${String(hour).padStart(2, '0')}:00`);
    expect(slant).toBeLessThan(0);
    expect(strength).toBeGreaterThan(0.5);
    expect(strength).toBeLessThanOrEqual(1);
  }
});
