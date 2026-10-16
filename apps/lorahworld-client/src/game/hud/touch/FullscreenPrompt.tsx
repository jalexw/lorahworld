"use client";

import type { ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import useMediaQuery from "@/hooks/useMediaQuery";
import useFullscreen from "@/hooks/useFullscreen";
import useHomeScreenApp from "@/hooks/useHomeScreenApp";
import { PHONE_SIZE_MEDIA_QUERY } from "@/lib/InputDevice";
import {
  resolveFullscreenPrompt,
  type FullscreenPromptKind,
} from "@/lib/fullscreen-prompt";
import useFullscreenPromptStore from "@/stores/useFullscreenPromptStore";
import FullscreenOffer from "./FullscreenOffer";
import HomeScreenHint from "./HomeScreenHint";

/**
 * On a phone-sized screen, an offer of the whole screen — a phone
 * browser's own bars take a good part of a short screen. Where the
 * browser has the Fullscreen API it is one tap (browsers refuse it without
 * one); on an iPhone, which has none, it shows how to add the game to the
 * home screen instead. Shown over the loading screen and the HUD until the
 * player takes it or waves it away, and never once the game is fullscreen
 * or was opened from the home screen (lib/fullscreen-prompt.ts decides).
 */
export default function FullscreenPrompt(): ReactNode {
  const phoneSized: boolean = useMediaQuery(PHONE_SIZE_MEDIA_QUERY);
  const homeScreenApp: boolean = useHomeScreenApp();
  const { supported, active, enter } = useFullscreen();
  const dismissed: boolean = useFullscreenPromptStore((state) => state.dismissed);
  const dismiss = useFullscreenPromptStore((state) => state.dismiss);

  const kind: FullscreenPromptKind | null = resolveFullscreenPrompt({
    phoneSized,
    homeScreenApp,
    fullscreenSupported: supported,
    fullscreenActive: active,
    dismissed,
  });
  if (kind === null) {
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
      )}
    >
      {kind === "fullscreen" ? (
        <FullscreenOffer
          onEnter={(): void => {
            enter();
            dismiss();
          }}
          onDismiss={dismiss}
        />
      ) : (
        <HomeScreenHint onDismiss={dismiss} />
      )}
    </div>
  );
}
