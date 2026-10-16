"use client";

import type { ReactElement } from "react";
import { X } from "lucide-react";

/** The look the fullscreen offers share: dark glass with a gold rim. */
export const PROMPT_SURFACE_CLASS_NAME =
  "border border-primary/40 bg-black/70 text-xs text-white shadow-lg backdrop-blur-sm";

/** The offer's one gold button. */
export const PROMPT_PRIMARY_BUTTON_CLASS_NAME =
  "rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground hover:cursor-pointer";

export interface PromptDismissButtonProps {
  onDismiss: () => void;
}

/** The ✕ that waves an offer away for the rest of the visit. */
export function PromptDismissButton({ onDismiss }: PromptDismissButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label="Not now"
      onClick={onDismiss}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/80 hover:cursor-pointer hover:bg-white/10"
    >
      <X className="h-4 w-4" />
    </button>
  );
}
