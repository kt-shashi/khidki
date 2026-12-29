/** A four-pane window with one pane lit. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M13 4h5.6A1.4 1.4 0 0 1 20 5.4V11h-7z" fill="var(--light)" />
      <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="3.2" stroke="currentColor" strokeWidth="2" />
      <path d="M12 3v18M3 12h18" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
