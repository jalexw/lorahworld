"use client";

import { create } from "zustand";

export interface ILocalPlayerSprintStore {
  /**
   * Whether the local player's held input counts as sprinting right now
   * (the sprint key while pushing forward and not crouching — see
   * `isSprintingInput` in the common package).
   *
   * The server echoes every player's sprint state back in their movement
   * events, but that costs a round trip; for the character this client
   * controls the input itself is the freshest source, exactly like the
   * crouch state. It is written from the input loop and read from the frame
   * loop via getState() — never subscribed to — so sprinting does not
   * re-render the scene.
   */
  sprinting: boolean;
  setSprinting: (sprinting: boolean) => void;
}

export const useLocalPlayerSprintStore = create<ILocalPlayerSprintStore>(
  (set, get) => ({
    sprinting: false,
    setSprinting: (sprinting: boolean) => {
      if (get().sprinting === sprinting) {
        return;
      }
      set({ sprinting });
    },
  }),
);

export default useLocalPlayerSprintStore;
