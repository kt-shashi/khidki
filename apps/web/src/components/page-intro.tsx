import type { ReactNode } from 'react';
import { WindowLight } from './window-light';

/** The top of every page that is not a list of jobs or a job. */
export function PageIntro({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <>
      <WindowLight now={new Date()} faint />
      <div className="mt-10 mb-12 max-w-2xl sm:mt-16">
        <h1 className="text-[clamp(2.2rem,6vw,3.4rem)] leading-[1.02] font-[560] tracking-[-0.03em]">
          {title}
        </h1>
        {children && <div className="mt-5 text-[1.13rem] leading-relaxed text-soft">{children}</div>}
      </div>
    </>
  );
}

/** Running text with sensible spacing for headings, paragraphs, lists and links. */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-2xl leading-relaxed [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-4 [&_h2]:mt-12 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-[560] [&_li]:mt-2 [&_p+p]:mt-4 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:marker:text-[var(--light)] [&_ul+p]:mt-4">
      {children}
    </div>
  );
}
