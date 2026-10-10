"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@schemavaults/ui";
import useMediaQuery from "@/hooks/useMediaQuery";
import useFullscreen from "@/hooks/useFullscreen";
import { PHONE_SIZE_MEDIA_QUERY } from "@/lib/InputDevice";
import useFullscreenPromptStore from "@/stores/useFullscreenPromptStore";

/**
 * On a phone-sized screen, an offer to play fullscreen — a phone browser's
 * own bars take a good part of a short screen, and only a tap can ask for
 * fullscreen (browsers refuse it without a gesture). Shown over the
 * loading screen and the HUD until the player takes it, waves it away, or
 * is already fullscreen; never where the browser cannot go fullscreen (an
 * iPhone, where adding the game to the home screen is the way).
 */
export default function FullscreenPrompt(): ReactNode {
  const phoneSized: boolean = useMediaQuery(PHONE_SIZE_MEDIA_QUERY);
  const { supported, active, enter } = useFullscreen();
  const dismissed: boolean = useFullscreenPromptStore((state) => state.dismissed);
  const dismiss = useFullscreenPromptStore((state) => state.dismiss);

  if (!phoneSized || !supported || active || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      className={cn(
        "pointer-events-auto absolute left-1/2 z-20 -translate-x-1/2",
        // Under the player panel and the folded menu row on a narrow
        // screen; up in the top row's gap on a wide one
        "top-[max(6.75rem,calc(env(safe-area-inset-top)+6.75rem))] sm:top-[max(0.75rem,env(safe-area-inset-top))]",
        "flex flex-row items-center gap-2 rounded-full border border-primary/40 bg-black/70 py-1 pl-1 pr-1 text-xs text-white shadow-lg backdrop-blur-sm",
      )}
    >
      <button
        type="button"
        onClick={(): void => {
          enter();
          dismiss();
        }}
        className="rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground hover:cursor-pointer"
      >
        Play fullscreen
      </button>
      <button
        type="button"
        aria-label="Not now"
        onClick={dismiss}
        className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 hover:cursor-pointer hover:bg-white/10"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
