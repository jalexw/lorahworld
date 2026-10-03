"use client";

import type { FocusEvent, ReactElement } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@schemavaults/ui";

/**
 * Opens the tooltip on focus only when the focus is visible (keyboard
 * navigation). A select hands focus back to its trigger after a mouse pick, and
 * without this the label would pop up — and linger — after every choice.
 */
function openOnlyOnVisibleFocus(event: FocusEvent<HTMLElement>): void {
  if (!event.currentTarget.matches(":focus-visible")) {
    event.preventDefault();
  }
}

export interface PreviewToolbarTooltipProps {
  /** The control's name, shown in place of a written label. */
  label: string;
  /** The toolbar button, toggle or select trigger being labelled. */
  children: ReactElement;
}

/**
 * Labels one control of the character preview toolbar, which shows icons and
 * current values instead of written labels to stay a single compact row.
 */
export default function PreviewToolbarTooltip({
  label,
  children,
}: PreviewToolbarTooltipProps): ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger asChild onFocus={openOnlyOnVisibleFocus}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
