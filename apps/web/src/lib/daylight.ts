export interface Daylight {
  /** Degrees the beam leans. Low sun throws long, slanted light. */
  slant: number;
  /** How strong the beam is, relative to the theme's own strength. */
  strength: number;
}

const indianHour = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', timeZone: 'Asia/Kolkata' });

/** The window light follows the clock in India: slanted at either end of the day, steep at noon. */
export function daylightAt(now: Date): Daylight {
  const hour = Number(indianHour.format(now));
  if (hour < 6 || hour >= 19) return { slant: -26, strength: 0.8 };
  const fromNoon = Math.abs(hour - 12.5) / 6.5;
  return { slant: Math.round(-14 - 16 * fromNoon), strength: 0.85 + 0.15 * fromNoon };
}
