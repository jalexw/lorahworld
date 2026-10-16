"use client";

import { useState, type ReactElement } from "react";
import { Share, SquarePlus } from "lucide-react";
import { cn } from "@schemavaults/ui";
import {
  PROMPT_PRIMARY_BUTTON_CLASS_NAME,
  PROMPT_SURFACE_CLASS_NAME,
  PromptDismissButton,
} from "./PromptSurface";

export interface HomeScreenHintProps {
  onDismiss: () => void;
}

const INLINE_ICON_CLASS_NAME = "mx-0.5 inline h-3.5 w-3.5 align-text-bottom";

/**
 * "Play fullscreen" where the browser has no Fullscreen API for pages
 * (every iPhone browser): the way there is adding the game to the home
 * screen and opening it from its icon, where the web app manifest drops
 * the browser's bars. Folded into a pill like the one-tap offer; a tap
 * unfolds the steps. A home screen app keeps its own sign-in, apart from
 * the browser's, so the steps say so.
 */
export default function HomeScreenHint({ onDismiss }: HomeScreenHintProps): ReactElement {
  const [open, setOpen] = useState<boolean>(false);

  if (!open) {
    return (
      <div
        className={cn(
          PROMPT_SURFACE_CLASS_NAME,
          "flex flex-row items-center gap-2 rounded-full p-1",
        )}
      >
        <button
          type="button"
          aria-expanded={false}
          onClick={(): void => setOpen(true)}
          className={cn(PROMPT_PRIMARY_BUTTON_CLASS_NAME, "flex flex-row items-center gap-1.5")}
        >
          <Share className="h-3.5 w-3.5" />
          Play fullscreen
        </button>
        <PromptDismissButton onDismiss={onDismiss} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        PROMPT_SURFACE_CLASS_NAME,
        "flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl p-3",
      )}
    >
      <p className="font-display text-sm font-semibold text-primary">
        Play fullscreen from your Home Screen
      </p>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-white/90">
        <li>
          Tap Share
          <Share aria-hidden className={INLINE_ICON_CLASS_NAME} />
          (it may be under the ••• menu)
        </li>
        <li>
          Choose <span className="font-semibold">Add to Home Screen</span>
          <SquarePlus aria-hidden className={INLINE_ICON_CLASS_NAME} />
        </li>
        <li>Open Lorahworld from its new icon</li>
      </ol>
      <p className="text-white/60">You may need to sign in again there.</p>
      <button
        type="button"
        onClick={onDismiss}
        className={cn(PROMPT_PRIMARY_BUTTON_CLASS_NAME, "self-end")}
      >
        Got it
      </button>
    </div>
  );
}
