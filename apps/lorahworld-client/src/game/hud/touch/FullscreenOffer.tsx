"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import {
  PROMPT_PRIMARY_BUTTON_CLASS_NAME,
  PROMPT_SURFACE_CLASS_NAME,
  PromptDismissButton,
} from "./PromptSurface";

export interface FullscreenOfferProps {
  /** Go fullscreen — called from the tap, which browsers require. */
  onEnter: () => void;
  onDismiss: () => void;
}

/** "Play fullscreen", where the browser has the Fullscreen API: one tap. */
export default function FullscreenOffer({
  onEnter,
  onDismiss,
}: FullscreenOfferProps): ReactElement {
  return (
    <div
      className={cn(
        PROMPT_SURFACE_CLASS_NAME,
        "flex flex-row items-center gap-2 rounded-full p-1",
      )}
    >
      <button
        type="button"
        onClick={onEnter}
        className={PROMPT_PRIMARY_BUTTON_CLASS_NAME}
      >
        Play fullscreen
      </button>
      <PromptDismissButton onDismiss={onDismiss} />
    </div>
  );
}
