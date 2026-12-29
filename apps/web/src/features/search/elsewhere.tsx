import type { JobFilters } from '@khidki/db';
import { PORTALS, portalHref } from './portals';

/** Where to look next. Said plainly, because no single site has every job. */
export function Elsewhere({ filters }: { filters: JobFilters }) {
  return (
    <section aria-labelledby="elsewhere" className="mt-20 max-w-2xl">
      <h2 id="elsewhere" className="text-xl font-[560]">
        Look beyond this window
      </h2>
      <p className="mt-2 leading-relaxed text-soft">
        These sites have many more jobs in India, but do not allow them to be shown elsewhere.
      </p>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
        {PORTALS.map((portal) => (
          <li key={portal.name}>
            <a
              href={portalHref(portal, filters.query, filters.market)}
              target="_blank"
              rel="noopener"
              className="underline decoration-line decoration-2 underline-offset-[5px] transition-colors hover:decoration-ink"
            >
              {portal.name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
