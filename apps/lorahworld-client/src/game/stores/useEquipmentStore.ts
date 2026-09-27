"use client";

import { create } from "zustand";
import type { EquipmentState } from "@lorahworld/common/Equipment";
import isValidUuid from "@/lib/isValidUuid";

export interface EquipmentStoreState {
  /** uid => what that player wears, as last announced by the server. */
  equipment: Record<string, EquipmentState>;
  setPlayerEquipment: (uid: string, equipment: EquipmentState) => void;
  removePlayerEquipment: (uid: string) => void;
}

/**
 * What every player in the world wears (the local player included), fed by
 * `playerEquipmentUpdated`. Server-authoritative like the inventory: there
 * is no optimistic edit, the rig re-renders from the latest snapshot.
 */
export const useEquipmentStore = create<EquipmentStoreState>((set) => ({
  equipment: {},

  setPlayerEquipment: (uid: string, equipment: EquipmentState) => {
    if (!isValidUuid(uid)) {
      throw new TypeError(
        "Expected first argument to setPlayerEquipment to be a valid user ID!",
        { cause: `Bad UUID: '${uid}'` },
      );
    }
    return set((state) => ({
      equipment: { ...state.equipment, [uid]: equipment },
    }));
  },

  removePlayerEquipment: (uid: string) =>
    set((state) => {
      const { [uid]: _removed, ...remaining } = state.equipment;
      return { equipment: remaining };
    }),
}));

/** What one player wears, or undefined until the server has said. */
export function usePlayerEquipment(uid: string): EquipmentState | undefined {
  return useEquipmentStore((state) => state.equipment[uid]);
}

export default useEquipmentStore;
