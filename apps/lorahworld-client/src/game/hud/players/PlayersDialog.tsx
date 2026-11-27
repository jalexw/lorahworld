"use client";

import type { ReactElement } from "react";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@schemavaults/ui";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import usePlayerListStore from "@/stores/usePlayerListStore";
import useChatStore from "@/stores/useChatStore";
import PlayerListPanel from "./PlayerListPanel";
import useLocalPlayerListRows from "./useLocalPlayerListRows";

/**
 * Who is online, as a menu dialog (the touch menu's Players button): the
 * Tab overlay's list, with a Whisper button on every other playing
 * player's row that opens the chat with `/msg <name> ` typed in.
 */
export default function PlayersDialog(): ReactElement {
  const open: boolean = usePlayerListStore((state) => state.open);
  const setOpen = usePlayerListStore((state) => state.setOpen);
  const rows = useLocalPlayerListRows();

  function whisper(character_name: string): void {
    setOpen(false);
    useChatStore.getState().openChat(`/msg ${character_name} `);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <GameDialogContent className="flex max-h-[85dvh] flex-col gap-3 sm:max-w-md">
        <DialogHeader className="pr-10">
          <DialogTitle className="font-display tracking-wide">Players</DialogTitle>
          <DialogDescription>
            Everyone on the server, and where they are. Whisper to start a private
            conversation only the two of you see.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto">
          {rows === null ? (
            <p className="text-sm text-muted-foreground">Asking the server who is online…</p>
          ) : (
            <PlayerListPanel rows={rows} tone="dialog" onWhisper={whisper} />
          )}
        </div>
      </GameDialogContent>
    </Dialog>
  );
}
