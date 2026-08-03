"use client";

import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
} from "@schemavaults/ui";
import type { ReactElement } from "react";
import useGameMenuOpenStore from "@/stores/useGameMenuOpenStore";
import Link from "next/link";
import { LogOut } from "lucide-react";
import useShouldRenderGridLinesStore from "@/stores/useShouldRenderGridLinesStore";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";

function GameMenuDialog(): ReactElement {
  const { open, setOpen } = useGameMenuOpenStore();
  const { grid, setGridVisible } = useShouldRenderGridLinesStore();
  const player = useControlledPlayer();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Game menu</DialogTitle>
          <DialogDescription>Edit your game settings here!</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 items-stretch justify-start">
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="display-character-name-field">Character</Label>
            <code id="display-character-name-field">{player.character_name}</code>
          </div>
          <div className="flex flex-row justify-between items-center">
            <Label htmlFor="render-grid">Render Grid</Label>
            <Checkbox
              id="render-grid"
              name="render-grid"
              checked={grid}
              onCheckedChange={setGridVisible}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button
              variant="outline"
              className="hover:cursor-pointer pointer-events-auto"
            >
              Close Menu
            </Button>
          </DialogClose>
          {/* Back to the lobby (not the index page): the socket stays
              connected, so the player can pick another character or rejoin
              without reconnecting to the server. */}
          <Link href="/game/lobby">
            <Button className="flex flex-row flex-nowrap gap-2 hover:cursor-pointer pointer-events-auto">
              <LogOut className="h-4 w-4" /> Leave Game
            </Button>
          </Link>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { GameMenuDialog, GameMenuDialog as default };
