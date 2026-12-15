"use client";

import type { ComponentProps, MouseEvent, ReactElement } from "react";
import { DialogClose } from "@schemavaults/ui";
import { requestGamePointerLock } from "@/game/controls/game-canvas-pointer-lock";

/**
 * `DialogClose` for the dialogs over the game (their close "X" and their
 * footers' Close buttons): closing one with a click hands the mouse
 * straight back to looking around — the click is the user gesture the
 * browser asks for — instead of waiting for another click on the canvas.
 * Escape closes them too, but leaves the mouse free (the browser would not
 * take the lock on an Escape anyway). Not with the touch controls or while
 * a gamepad plays, which look without the lock.
 */
export default function GameDialogClose({
  onClick,
  ...props
}: ComponentProps<typeof DialogClose>): ReactElement {
  return (
    <DialogClose
      {...props}
      onClick={(event: MouseEvent<HTMLButtonElement>): void => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          requestGamePointerLock();
        }
      }}
    />
  );
}
