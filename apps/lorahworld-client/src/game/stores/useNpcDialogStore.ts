"use client";

// useNpcDialogStore.ts
//
// The conversation this client's player is having with an NPC, as the
// server last told it (`npcDialog`): which NPC, the node of their dialog
// shown and the replies offered — or none (closed). The dialog panel shows
// it; a reply sent waits (`awaiting_reply`) until the server answers with
// the next node. Shaped like the other menu dialogs' stores (`open`,
// `lastStateModification`, see `menu-dialogs.ts`), so while it is open the
// mouse is free, the game's controls pause, and the Escape that closes it
// does not open the game menu as well.

import { create } from "zustand";

export interface INpcDialogShown {
  npc_id: string;
  node_id: string;
  /** Indices into the node's choices, of the replies offered. */
  choices: readonly number[];
}

export interface INpcDialogStore {
  open: boolean;
  lastStateModification: number;
  /** What is shown; null while closed. */
  shown: INpcDialogShown | null;
  /** Set while a reply has been sent and the server has not answered. */
  awaiting_reply: boolean;
  /** The server showed a node. */
  showNode: (shown: INpcDialogShown) => void;
  /** A reply went to the server. */
  markAwaitingReply: () => void;
  /** The talk is over (the server said so, or the player walked away from the panel). */
  closeDialog: () => void;
  /** The menu dialogs' shared open/close: only closes. */
  setOpen: (open: boolean) => void;
}

const useNpcDialogStore = create<INpcDialogStore>((set, get) => ({
  open: false,
  lastStateModification: Date.now(),
  shown: null,
  awaiting_reply: false,
  showNode: (shown: INpcDialogShown): void =>
    set({
      open: true,
      shown: { npc_id: shown.npc_id, node_id: shown.node_id, choices: [...shown.choices] },
      awaiting_reply: false,
      // Opening is a toggle; moving on to another node is not
      ...(get().open ? {} : { lastStateModification: Date.now() }),
    }),
  markAwaitingReply: (): void => set({ awaiting_reply: true }),
  closeDialog: (): void => {
    if (get().open) {
      set({ open: false, shown: null, awaiting_reply: false, lastStateModification: Date.now() });
    }
  },
  setOpen: (open: boolean): void => {
    if (!open) {
      get().closeDialog();
    }
  },
}));

export default useNpcDialogStore;
