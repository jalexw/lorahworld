"use client";

import { useMemo } from "react";
import type { PartyInviteView, PartyPlayer } from "@lorahworld/common/Parties";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import type GameServerConnection from "@/lib/GameServerConnection";
import useChatStore from "@/stores/useChatStore";
import {
  answerPartyInvite,
  inviteToParty,
  leaveParty,
  promotePartyLeader,
  removeFromParty,
} from "./party-actions";

export interface IPartyActions {
  invite: (character_name: string) => void;
  answer: (invite: PartyInviteView, accept: boolean) => void;
  leave: () => void;
  remove: (member: PartyPlayer) => void;
  promote: (member: PartyPlayer) => void;
}

/**
 * The party's actions for the HUD's buttons (the Players dialog, the party
 * frames' invitation), on the game server connection: like the chat's
 * /party commands, each prints only what went wrong in the chat.
 */
export default function usePartyActions(): IPartyActions {
  const connectionRef = useGameServerConnectionRef();
  return useMemo((): IPartyActions => {
    const report = (text: string): void => {
      useChatStore.getState().addSystemMessage(text);
    };
    const withConnection = (run: (connection: GameServerConnection) => void): void => {
      const connection: GameServerConnection | null = connectionRef.current;
      if (connection) {
        run(connection);
      } else {
        report("Not connected to the game server.");
      }
    };
    return {
      invite: (character_name) => withConnection((connection) => inviteToParty(connection, character_name, report)),
      answer: (invite, accept) =>
        withConnection((connection) => answerPartyInvite(connection, invite, accept, report)),
      leave: () => withConnection((connection) => leaveParty(connection, report)),
      remove: (member) => withConnection((connection) => removeFromParty(connection, member, report)),
      promote: (member) => withConnection((connection) => promotePartyLeader(connection, member, report)),
    };
  }, [connectionRef]);
}
