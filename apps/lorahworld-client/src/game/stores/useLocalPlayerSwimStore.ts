"use client";

import { create } from "zustand";

export interface ILocalPlayerSwimStore {
  /**
   * Whether the local player is swimming right now: afloat in open water
   * too deep to stand in (the prediction engine's `isPlayerSwimming`).
   *
   * The server echoes every player's swimming back in their movement
   * events, but for the character this client controls the prediction is
   * the freshest source, exactly like its crouch. Written from the input
   * loop and read from the frame loop via getState() — never subscribed
   * to — so swimming does not re-render the scene.
   */
  swimming: boolean;
  setSwimming: (swimming: boolean) => void;
}

export const useLocalPlayerSwimStore = create<ILocalPlayerSwimStore>((set, get) => ({
  swimming: false,
  setSwimming: (swimming: boolean) => {
    if (get().swimming === swimming) {
      return;
    }
    set({ swimming });
  },
}));

export default useLocalPlayerSwimStore;
