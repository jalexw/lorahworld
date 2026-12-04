"use client";

import { create } from "zustand";
import type { PartyInviteView, PartyView } from "@lorahworld/common/Parties";
import type { AnnouncePartyUpdatedEvent } from "@lorahworld/common/SocketEvents";

/**
 * Where the local player stands with parties, as the server last said
 * (`partyUpdated`: the answer to the connection's first `queryParty`, then
 * again whenever their party or the invitations out to them change):
 * their party — its members in join order, where each plays, who is away,
 * whom it invited — and the invitations waiting on them. Connection-scoped:
 * filled by `GameServerPartyWatcher` and emptied when the connection goes,
 * so the HUD's party frames, the Players dialog, the name tags, the map
 * and the chat's /party all read the one copy.
 */
export interface IPartyStore {
  /** Null outside a party (and until the server first says). */
  party: PartyView | null;
  invites: readonly PartyInviteView[];
  setParty: (event: AnnouncePartyUpdatedEvent) => void;
  clearParty: () => void;
}

const usePartyStore = create<IPartyStore>((set) => ({
  party: null,
  invites: [],
  setParty: (event: AnnouncePartyUpdatedEvent): void => {
    set({ party: event.party, invites: event.invites });
  },
  clearParty: (): void => {
    set({ party: null, invites: [] });
  },
}));

export default usePartyStore;
