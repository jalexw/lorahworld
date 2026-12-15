"use client";

import useGameLoadingState from "@/hooks/useGameLoadingState";
import {
  gameInitialLoadingItemLabels,
  gameLoadingProgress,
  iterateLoadingStates,
  type GameInitialLoadingState,
  type GameLoadingProgress,
} from "@/lib/GameInitialLoadingState";
import TitleScreen from "@/components/title-screen/TitleScreen";
import { Button, cn, VisuallyHidden } from "@schemavaults/ui";
import { CheckCircle, Loader2, LogOut } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type ReactElement } from "react";
import useLeaveGame from "@/hooks/useLeaveGame";
import { freezeAnimationsUnder } from "@/lib/freeze-animations";
import { FullscreenPrompt } from "@/game/hud/touch";

interface CancelJoiningGameButtonProps {
  onCancel: () => void;
}

function ExitToHomepage({ onCancel }: CancelJoiningGameButtonProps): ReactElement {
  return (
    <div className="absolute top-4 right-4">
      <Button
        onClick={onCancel}
        className="flex items-center justify-center hover:cursor-pointer p-2"
      >
        <LogOut className="w-4 md:w-6 h-4 md:h-6" />
        <VisuallyHidden>Cancel joining game</VisuallyHidden>
      </Button>
    </div>
  );
}

function LoadingProgressBar({ completed, total, fraction }: GameLoadingProgress): ReactElement {
  return (
    <div
      role="progressbar"
      aria-label="Loading progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={completed}
      className="h-2.5 w-full overflow-hidden rounded-full border border-primary/40 bg-black/50"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#9a6b23] via-[#d4a94f] to-[#f7e4ad] transition-[width] duration-500 ease-out"
        style={{ width: `${Math.round(fraction * 100)}%` }}
      />
    </div>
  );
}

/** How long the loading screen takes to fade out over the world. */
export const LOADING_SCREEN_FADE_MS = 800 as const satisfies number;

export interface GameLoadingPageProps {
  /** The world is on screen beneath: fade out over it, then call `onFadedOut`. */
  fadingOut?: boolean;
  onFadedOut?: () => void;
}

/**
 * The loading screen between the lobby and the world: the title screen's
 * night sky and wordmark, a gold progress bar, and each thing the game is
 * waiting on ticking off as it arrives — and, on a phone-sized screen, the
 * offer to play fullscreen, so the whole screen is the game's by the time
 * it opens. It lies over the game view while the view draws the world for
 * the first time, then fades out over it (`game-ready-gate.tsx`).
 */
function GameLoadingPage({ fadingOut = false, onFadedOut }: GameLoadingPageProps): ReactElement {
  const loadingStates: GameInitialLoadingState = useGameLoadingState();
  const cancelLoading = useLeaveGame();
  const progress: GameLoadingProgress = gameLoadingProgress(loadingStates);
  const rootRef = useRef<HTMLDivElement>(null);

  // Fading off the world, everything on the screen stops where it is — the
  // sky's twinkling stars and breathing glows, the spinners — so the fade
  // blends one layer over the game rather than every animated one again
  // each frame, in the very frames the arrival's swoop begins
  // (`lib/freeze-animations.ts`); shown again, it moves again
  useLayoutEffect(() => {
    const root = rootRef.current;
    return fadingOut && root ? freezeAnimationsUnder(root) : undefined;
  }, [fadingOut]);

  // A timer rather than `transitionend`, which never comes with reduced motion
  useEffect(() => {
    if (!fadingOut || !onFadedOut) {
      return;
    }
    const timer = setTimeout(onFadedOut, LOADING_SCREEN_FADE_MS);
    return (): void => clearTimeout(timer);
  }, [fadingOut, onFadedOut]);

  return (
    <div
      ref={rootRef}
      aria-hidden={fadingOut || undefined}
      className={cn(
        "fixed inset-0 z-40 overflow-y-auto",
        "transition-opacity ease-out motion-reduce:transition-none",
        // Clicks and touches reach the game the moment it shows
        fadingOut && "pointer-events-none opacity-0",
      )}
      style={{ transitionDuration: `${LOADING_SCREEN_FADE_MS}ms` }}
    >
      <TitleScreen
        tagline="Entering the world"
        panelClassName="max-w-md p-4 md:p-6"
        overlay={
          <>
            <ExitToHomepage onCancel={cancelLoading} />
            <FullscreenPrompt />
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-row items-center justify-between gap-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Loading game…
            </h2>
            <span className="text-sm tabular-nums text-muted-foreground">
              {progress.completed} / {progress.total}
            </span>
          </div>
          <LoadingProgressBar {...progress} />
          <ul className="flex flex-col justify-start items-stretch gap-1 text-sm">
            {iterateLoadingStates(
              loadingStates,
              ([key, loaded]): ReactElement => {
                const label: string = gameInitialLoadingItemLabels[key];
                return (
                  <li
                    key={key}
                    className={cn(
                      "w-full",
                      "flex flex-row",
                      "items-center justify-between",
                      loaded ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    <span>{label}</span>
                    {loaded ? (
                      <CheckCircle className="h-4 w-4 text-primary" />
                    ) : (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </li>
                );
              },
            )}
          </ul>
        </div>
      </TitleScreen>
    </div>
  );
}

export default GameLoadingPage;
