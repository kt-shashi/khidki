'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mt-16 max-w-2xl">
      <h1 className="text-[clamp(2.2rem,6vw,3.4rem)] leading-[1.02] font-[560] tracking-[-0.03em]">
        The window is stuck.
      </h1>
      <p className="mt-5 text-[1.13rem] text-soft">
        Something failed on our side. Trying again usually helps.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-8 h-12 rounded-[11px] bg-ink px-6 font-[560] text-wall transition-opacity hover:opacity-85"
      >
        Try again
      </button>
    </div>
  );
}
