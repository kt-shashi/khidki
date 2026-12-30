import { CheckIcon } from '@/components/icons';
import { formatCount } from '@/lib/format';
import { PARAMS } from '@khidki/search';

interface UnverifiedSwitchProps {
  on: boolean;
  /** How many jobs it would add. */
  count: number;
  onChange?: (() => void) | undefined;
}

/** Off at first: a job is shown when the employer's own page has it. */
export function UnverifiedSwitch({ on, count, onChange }: UnverifiedSwitchProps) {
  return (
    <label
      class="dropdown dropdown-pill switch-pill"
      title="Jobs from other job boards. They may have closed, and we cannot check."
    >
      <input
        type="checkbox"
        name={PARAMS.unverified}
        value="1"
        checked={on}
        onChange={onChange}
        class="sr-only"
      />
      <CheckIcon />
      Include unverified{!on && count > 0 && ` (${formatCount(count)})`}
    </label>
  );
}
