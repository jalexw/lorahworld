"use client";

import { useCallback, type ReactElement } from "react";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@schemavaults/ui";
import { MAX_PARTY_SIZE, type PartyView } from "@lorahworld/common/Parties";
import { partyStandingOf, type TPartyStanding } from "@/game/party/party-lookup";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import usePlayerListStore from "@/stores/usePlayerListStore";
import useChatStore from "@/stores/useChatStore";
import usePartyStore from "@/stores/usePartyStore";
import usePartyActions from "@/game/party/usePartyActions";
import PlayerListPanel from "./PlayerListPanel";
import PartySection from "./PartySection";
import useLocalPlayerListRows from "./useLocalPlayerListRows";

/**
 * Who is online and the local player's party, as a menu dialog (O, the
 * touch menu's Players button, the game menu's): the party at the top —
 * the invitations to answer, its members to manage — then the Tab
 * overlay's list, with Invite (while the party has room) and Whisper
 * (opening the chat with `/msg <name> ` typed in) on every other playing
 * player's row.
 */
export default function PlayersDialog(): ReactElement {
  const open: boolean = usePlayerListStore((state) => state.open);
  const setOpen = usePlayerListStore((state) => state.setOpen);
  const rows = useLocalPlayerListRows();
  const party: PartyView | null = usePartyStore((state) => state.party);
  const actions = usePartyActions();
  const roomInParty: boolean =
    party === null || party.members.length + party.invited.length < MAX_PARTY_SIZE;
  const partyStanding = useCallback((uid: string): TPartyStanding => partyStandingOf(party, uid), [party]);

  function openChat(draft: string): void {
    setOpen(false);
    useChatStore.getState().openChat(draft);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <GameDialogContent className="flex max-h-[85dvh] flex-col gap-3 sm:max-w-md">
        <DialogHeader className="pr-10">
          <DialogTitle className="font-display tracking-wide">Players</DialogTitle>
          <DialogDescription>
            Everyone on the server, and where they are. Invite someone into your party, or
            whisper to start a private conversation only the two of you see.
          </DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
          <PartySection onTalk={(): void => openChat("/p ")} />
          {rows === null ? (
            <p className="text-sm text-muted-foreground">Asking the server who is online…</p>
          ) : (
            <PlayerListPanel
              rows={rows}
              tone="dialog"
              onWhisper={(character_name: string): void => openChat(`/msg ${character_name} `)}
              partyStanding={partyStanding}
              onInvite={roomInParty ? actions.invite : undefined}
            />
          )}
        </div>
      </GameDialogContent>
    </Dialog>
  );
}
