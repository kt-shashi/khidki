export function readForm(form: HTMLFormElement): URLSearchParams {
  const params = new URLSearchParams();
  for (const [name, value] of new FormData(form)) {
    if (typeof value === 'string' && value.trim()) params.append(name, value.trim());
  }
  return params;
}

/** Wait for a short pause and for any input method composition to finish. */
export function watchQuery(input: HTMLInputElement, update: () => void) {
  let timer: number | undefined;
  const cancel = () => window.clearTimeout(timer);
  const schedule = (event: Event) => {
    cancel();
    if (event instanceof InputEvent && event.isComposing) return;
    if (!input.value.trim()) update();
    else timer = window.setTimeout(update, 180);
  };
  input.addEventListener('input', schedule);
  input.addEventListener('compositionend', schedule);
  window.addEventListener('popstate', cancel);
  return () => {
    cancel();
    input.removeEventListener('input', schedule);
    input.removeEventListener('compositionend', schedule);
    window.removeEventListener('popstate', cancel);
  };
}
