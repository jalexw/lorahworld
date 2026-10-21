"use client";

import type { ComponentProps, ReactElement } from "react";
import { Button, cn, DialogClose, DialogContent } from "@schemavaults/ui";
import { X } from "lucide-react";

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
 */
export default function GameDialogContent({
  className,
  children,
  ...props
}: ComponentProps<typeof DialogContent>): ReactElement {
  return (
    <DialogContent
      // The library appends its close button as the content's last child
      className={cn("[&>button:last-child:not([data-game-dialog-close])]:hidden", className)}
      {...props}
    >
      {children}
      <DialogClose asChild>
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
      </DialogClose>
    </DialogContent>
  );
}
