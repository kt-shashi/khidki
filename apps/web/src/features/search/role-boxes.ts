/** Ticking a field ticks all its roles, and a field is ticked when all its roles are. */
export function followField(box: EventTarget | null): void {
  if (!(box instanceof HTMLInputElement) || box.type !== 'checkbox') return;
  const [field, ...roles] = [
    ...(box.closest('fieldset')?.querySelectorAll<HTMLInputElement>('input[type="checkbox"]') ?? []),
  ];
  if (!field || roles.length === 0) return;
  if (box === field) for (const role of roles) role.checked = field.checked;
  else field.checked = roles.every((role) => role.checked);
}
