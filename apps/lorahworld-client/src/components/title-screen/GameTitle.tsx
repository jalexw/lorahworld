import type { ReactElement, ReactNode } from "react";

export interface GameTitleProps {
  /** A line under the wordmark: a tagline, or what the page is doing. */
  tagline?: ReactNode;
}

/**
 * The "Lorahworld" wordmark of the title screen, the connect page and the
 * loading screen: gilded display capitals over a small gold flourish.
 */
export default function GameTitle({ tagline }: GameTitleProps): ReactElement {
  return (
    <header className="flex flex-col items-center gap-3 text-center">
      <h1
        className={
          "font-display text-5xl font-bold tracking-wide sm:text-6xl md:text-7xl " +
          "bg-gradient-to-b from-[#f7e4ad] via-[#d4a94f] to-[#9a6b23] bg-clip-text text-transparent " +
          "drop-shadow-[0_2px_14px_rgba(212,169,79,0.35)]"
        }
      >
        Lorahworld
      </h1>
      <div aria-hidden="true" className="flex items-center gap-3">
        <span className="h-px w-16 bg-gradient-to-r from-transparent to-primary/70 sm:w-24" />
        <span className="h-1.5 w-1.5 rotate-45 bg-primary" />
        <span className="h-px w-16 bg-gradient-to-l from-transparent to-primary/70 sm:w-24" />
      </div>
      {tagline && (
        <p className="text-balance font-display text-sm uppercase tracking-[0.12em] text-foreground/80 sm:tracking-[0.2em]">
          {tagline}
        </p>
      )}
    </header>
  );
}
