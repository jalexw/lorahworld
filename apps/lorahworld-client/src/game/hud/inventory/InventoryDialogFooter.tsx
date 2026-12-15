"use client";

import type { ReactElement } from "react";
import { Button, DialogFooter } from "@schemavaults/ui";
import GameDialogClose from "@/game/hud/dialog/GameDialogClose";

export interface InventoryDialogFooterProps {
  /** Whether a stack is picked up, so there is something to drop. */
  canDrop: boolean;
  /** Throw one (`quantity` 1) or the whole picked stack (undefined). */
  onDrop: (quantity: number | undefined) => void;
}

/** The inventory menu's footer: drop the picked stack, or close the menu. */
export default function InventoryDialogFooter({
  canDrop,
  onDrop,
}: InventoryDialogFooterProps): ReactElement {
  return (
    <DialogFooter className="gap-2 sm:justify-between">
      <div className="flex flex-row gap-2">
        <Button
          variant="outline"
          disabled={!canDrop}
          onClick={(): void => {
            onDrop(1);
          }}
          className="hover:cursor-pointer pointer-events-auto"
        >
          Drop one
        </Button>
        <Button
          variant="outline"
          disabled={!canDrop}
          onClick={(): void => {
            onDrop(undefined);
          }}
          className="hover:cursor-pointer pointer-events-auto"
        >
          Drop stack
        </Button>
      </div>
      <GameDialogClose asChild>
        <Button className="hover:cursor-pointer pointer-events-auto">
          Close
        </Button>
      </GameDialogClose>
    </DialogFooter>
  );
}
