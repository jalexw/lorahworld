"use client";

import type { ComponentProps, ReactElement } from "react";
import { Button, cn, DialogContent } from "@schemavaults/ui";
import { X } from "lucide-react";
import { requestGamePointerLock } from "@/game/controls/game-canvas-pointer-lock";
import GameDialogClose from "./GameDialogClose";

/**
 * Where the close button sits: 0.75rem in from the dialog's top-right
 * corner — where the touch controls' menu row sits on the screen — or
 * further when the dialog reaches into the screen's safe area (the notch, a
 * camera cutout, the rounded corners), which the game page's
 * `viewport-fit=cover` lets it cover. The dialogs are centred, so a
 * dialog's edge lies half of what it leaves of the viewport from the
 * screen's (`100%` is the dialog's own height / width): a dialog that fills
 * the screen, like the map, clears the whole inset, a small one none of it.
 */
const CLOSE_BUTTON_POSITION: string = cn(
  "top-[max(0.75rem,calc(env(safe-area-inset-top)-(100dvh-100%)/2))]",
  "right-[max(0.75rem,calc(env(safe-area-inset-right)-(100vw-100%)/2))]",
);

/**
 * `DialogContent` for the dialogs over the game (the inventory, skills,
 * map, chest and game menu). The UI library's own close "X" is a 16px glyph
 * 1rem from the corner: under a thumb it is easily missed, and on the
 * full-screen map in fullscreen it lands in the screen's corner, leaving a
 * touch screen no way to close the map (no Escape key, no backdrop to tap).
 * This hides it and draws a close button the size of the touch menu row's
 * buttons, kept clear of the safe area.
 *
 * Closing a dialog with a click — that button, a footer's Close
 * (`GameDialogClose`) or a click outside the dialog — hands the mouse back
 * to looking around: the click is the gesture the browser asks for before
 * it locks the pointer. Escape closes it too but leaves the mouse free.
 */
export default function GameDialogContent({
  className,
  children,
  onInteractOutside,
  ...props
}: ComponentProps<typeof DialogContent>): ReactElement {
  return (
    <DialogContent
      // The library appends its close button as the content's last child
      className={cn("[&>button:last-child:not([data-game-dialog-close])]:hidden", className)}
      onInteractOutside={(event): void => {
        onInteractOutside?.(event);
        // Called before the dialog dismisses itself, after Radix has
        // declined to for a right (or ctrl-) click and for focus moving
        // out of a modal: whatever is not prevented by now closes it
        if (!event.defaultPrevented && event.detail.originalEvent.type === "pointerdown") {
          requestGamePointerLock();
        }
      }}
      {...props}
    >
      {children}
      <GameDialogClose asChild>
        <Button
          variant="ghost"
          size="icon"
          data-game-dialog-close=""
          className={cn(
            "absolute rounded-full text-muted-foreground hover:text-foreground",
            CLOSE_BUTTON_POSITION,
          )}
        >
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </Button>
      </GameDialogClose>
    </DialogContent>
  );
}
