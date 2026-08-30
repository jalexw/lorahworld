"use client";

// usePortalDestinationStore.ts
//
// Which world the portal blocks this player places should lead to. Portal
// destinations are chosen per placement (the wire request carries one), but
// the portal *item* is static — so the chat's `/portal <world>` command sets
// the destination here and the combat controls read it when a portal block
// is placed. Deliberately not persisted: the destination names a world on
// whichever server this session is connected to, so remembering it across
// sessions (and servers) would mostly remember something wrong.

import { create } from "zustand";
import type { WorldId } from "@lorahworld/common/WorldDefinition";

export interface PortalDestinationStore {
  /** World placed portal blocks lead to; null until /portal sets one. */
  destination: WorldId | null;
  setDestination: (destination: WorldId) => void;
  clearDestination: () => void;
}

export const usePortalDestinationStore = create<PortalDestinationStore>()(
  (set) => ({
    destination: null,
    setDestination: (destination: WorldId) => set({ destination }),
    clearDestination: () => set({ destination: null }),
  }),
);

export default usePortalDestinationStore;
