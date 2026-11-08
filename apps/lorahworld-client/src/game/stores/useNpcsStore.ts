"use client";

// useNpcsStore.ts
//
// The NPCs standing in the world this client plays in, as the server
// announced them on arrival (`npcsInWorld`, see @lorahworld/common/Npcs):
// who each is and where they stand. Cleared with the other world-scoped
// stores on every world session boundary.

import { create } from "zustand";
import type { ServerNpcState } from "@lorahworld/common/Npcs";

export interface NpcsStore {
  /** npc id => the NPC. */
  npcs: Readonly<Record<string, ServerNpcState>>;
  setNpcs: (npcs: readonly ServerNpcState[]) => void;
  clearNpcs: () => void;
}

export const useNpcsStore = create<NpcsStore>()((set) => ({
  npcs: {},
  setNpcs: (npcs: readonly ServerNpcState[]): void =>
    set({ npcs: Object.fromEntries(npcs.map((npc) => [npc.npc_id, npc])) }),
  clearNpcs: (): void => set({ npcs: {} }),
}));

export default useNpcsStore;
