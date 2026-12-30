import { CREDITED, type Credit } from '@khidki/core/browser';

/** Names the job board a job came through, at the size its terms ask for. See jobs.css. */
export function CreditLink({ to }: { to: Credit }) {
  const { name, homepage } = CREDITED[to];
  return (
    <a class="credit" href={homepage} target="_blank" rel="noopener">
      Jobs by {name}
    </a>
  );
}
