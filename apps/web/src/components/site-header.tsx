import Link from 'next/link';
import { SavedLink } from '@/features/saved/saved-link';
import { LogoMark } from './logo';
import { ThemeToggle } from './theme-toggle';

const LINK = 'text-soft hover:text-ink transition-colors';

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center gap-5 px-5 py-6 text-[0.94rem] sm:gap-7 sm:px-6">
      <Link href="/" className="mr-auto flex items-center gap-2.5" aria-label="Khidki, home">
        <LogoMark className="size-6" />
        <span className="text-[1.3rem] leading-none font-[620] tracking-[-0.02em]">khidki</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-5 sm:gap-7">
        <Link href={'/companies'} className={LINK}>
          Companies
        </Link>
        <SavedLink className={LINK} />
        <Link href={'/about'} className={`${LINK} max-sm:hidden`}>
          About
        </Link>
      </nav>
      <ThemeToggle />
    </header>
  );
}
