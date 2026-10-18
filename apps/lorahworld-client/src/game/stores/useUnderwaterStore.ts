"use client";

import { create } from "zustand";

/**
 * Whether the camera is under the open water this frame (set by the water
 * effects only when it changes), for the HUD's underwater tint.
 */
export interface UnderwaterStore {
  underwater: boolean;
  setUnderwater: (underwater: boolean) => void;
}

export const useUnderwaterStore = create<UnderwaterStore>()((set) => ({
  underwater: false,
  setUnderwater: (underwater: boolean): void => set({ underwater }),
}));

export default useUnderwaterStore;
