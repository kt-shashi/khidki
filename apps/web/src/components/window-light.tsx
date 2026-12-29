import { daylightAt } from '@/lib/daylight';

const PANES = [0, 186, 372].flatMap((y) => [0, 166].map((x) => ({ x, y })));

/**
 * Light from a window, falling across the top corner of the page. Decoration only.
 * It is placed against the page itself, so it passes behind the header.
 */
export function WindowLight({ now, faint = false }: { now: Date; faint?: boolean }) {
  const { slant, strength } = daylightAt(now);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto max-w-5xl">
      <svg
        viewBox="0 0 700 620"
        className="absolute top-0 right-[-19rem] w-[41rem] animate-daybreak mask-b-from-45% mask-b-to-95% sm:right-[-6rem]"
        style={{ opacity: `calc(var(--beam-strength) * ${faint ? strength * 0.6 : strength})` }}
      >
        <defs>
          {/* One gradient across the whole window, so the beam fades as a single piece of light. */}
          <linearGradient id="beam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="540">
            <stop offset="0" stopColor="var(--beam)" />
            <stop offset="1" stopColor="var(--beam)" stopOpacity="0.25" />
          </linearGradient>
          <filter id="penumbra" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
        </defs>
        <g
          fill="url(#beam)"
          filter="url(#penumbra)"
          transform={`translate(${200 - slant * 5.4} -40) skewX(${slant}) rotate(7)`}
        >
          {PANES.map(({ x, y }) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="150" height="170" />
          ))}
        </g>
      </svg>
    </div>
  );
}
