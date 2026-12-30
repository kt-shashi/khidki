import { ROLE_GROUPS, ROLE_GROUP_IDS, roleName, rolesIn, type Role } from '@khidki/core/browser';
import { ChevronIcon } from '@/components/icons';
import { formatCount } from '@/lib/format';
import { FIELD, PARAMS } from '@khidki/search';
import { followField } from './role-boxes';

interface RolePickerProps {
  chosen: readonly Role[];
  /** Words to keep out of titles, separated by commas. */
  without: string;
  /** How many jobs each role has now. */
  counts: ReadonlyMap<Role, number>;
  onChange?: (() => void) | undefined;
}

const PANEL = 'role-panel';

function buttonText(chosen: readonly Role[]): string {
  const [first, ...rest] = chosen;
  if (!first) return 'Any role';
  return rest.length > 0 ? `${roleName(first)} +${rest.length}` : roleName(first);
}

/**
 * A list of roles to tick, several at once. The browser opens and closes it and
 * the boxes are part of the form, so it works without scripts too.
 */
export function RolePicker({ chosen, without, counts, onChange }: RolePickerProps) {
  const change =
    onChange &&
    ((event: Event) => {
      followField(event.target);
      onChange();
    });
  return (
    <>
      <button
        type="button"
        popovertarget={PANEL}
        class="dropdown dropdown-pill roles-button"
        data-chosen={chosen.length > 0 || without !== '' || undefined}
      >
        {buttonText(chosen)}
        <ChevronIcon />
      </button>
      <div id={PANEL} popover="auto" class="roles-panel" aria-label="Roles" role="group" onChange={change}>
        <div class="roles">
          {ROLE_GROUP_IDS.map((group) => {
            const roles = rolesIn(group);
            const { label } = ROLE_GROUPS[group];
            return (
              <fieldset key={group} data-hue={group}>
                <legend class="sr-only">{label}</legend>
                {roles.length > 1 && (
                  <label class="roles-field">
                    <input
                      type="checkbox"
                      name={FIELD}
                      value={group}
                      checked={roles.every((role) => chosen.includes(role))}
                    />
                    {label}
                  </label>
                )}
                {roles.map((role) => (
                  <label key={role} class={roles.length > 1 ? undefined : 'roles-field'}>
                    <input type="checkbox" name={PARAMS.roles} value={role} checked={chosen.includes(role)} />
                    {roleName(role)}
                    <span>{formatCount(counts.get(role) ?? 0)}</span>
                  </label>
                ))}
              </fieldset>
            );
          })}
        </div>
        <div class="roles-foot">
          <label>
            Leave out titles with
            <input
              key={without}
              type="text"
              name={PARAMS.without}
              defaultValue={without}
              placeholder="design, intern"
              autocomplete="off"
              maxLength={120}
            />
          </label>
          <button type="button" popovertarget={PANEL} popovertargetaction="hide">
            Done
          </button>
        </div>
      </div>
    </>
  );
}
