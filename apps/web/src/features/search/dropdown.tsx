import { ChevronIcon } from '@/components/icons';
import type { Choice } from './choices';

interface DropdownProps {
  choice: Choice;
  /** What the list is for, read out to people who cannot see it. */
  label: string;
  /** The place fills its side of the search bar. The filters below it are pills. */
  look: 'bar' | 'pill';
  onChange?: (() => void) | undefined;
}

/**
 * A real `<select>`, so it works by keyboard, with screen readers and without scripts.
 * Its looks are in dropdown.css. A browser that cannot style the open list shows its own.
 */
export function Dropdown({ choice, label, look, onChange }: DropdownProps) {
  return (
    <label class={`dropdown dropdown-${look}`} data-chosen={Boolean(choice.value) || undefined}>
      <span class="sr-only">{label}</span>
      <select name={choice.name} value={choice.value} onChange={onChange}>
        <option value="">{choice.placeholder}</option>
        {choice.options.map(({ value, label: text, count, hue }) => (
          <option key={value} value={value} data-count={count} data-hue={hue}>
            {text}
          </option>
        ))}
      </select>
      <ChevronIcon />
    </label>
  );
}
