import type { PropsWithChildren, ReactElement, ReactNode } from "react";
import SkyBackdrop from "@/components/sky-backdrop/SkyBackdrop";
import GameTitle from "./GameTitle";

export interface TitleScreenProps extends PropsWithChildren {
  /** The line under the wordmark. */
  tagline?: ReactNode;
  /** Classes sizing the panel holding the page's content: its width and padding. */
  panelClassName?: string;
  /** Fixed controls laid over the screen (an exit button in a corner). */
  overlay?: ReactNode;
}

/**
 * The frame of the pages on the way into the game — the homepage, the
 * connect page and the loading screen: the animated night sky behind, the
 * gilded wordmark, and the page's content on a dark panel edged in gold.
 */
export default function TitleScreen({
  tagline,
  panelClassName,
  overlay,
  children,
}: TitleScreenProps): ReactElement {
  return (
    <div className="relative isolate min-h-screen w-full overflow-x-hidden">
      <SkyBackdrop />
      <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
        <GameTitle tagline={tagline} />
        <section
          className={
            "w-full rounded-lg border border-primary/30 bg-card/85 " +
            "shadow-2xl shadow-black/60 " +
            (panelClassName ?? "max-w-md p-6")
          }
        >
          {children}
        </section>
      </main>
      {overlay}
    </div>
  );
}
