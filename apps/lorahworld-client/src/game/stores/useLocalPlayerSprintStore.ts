"use client";

import { create } from "zustand";

export interface ILocalPlayerSprintStore {
  /**
   * Whether the local player's latest predicted step ran as a sprint: the
   * sprint key while pushing forward and not crouching (`isSprintingInput`
   * in the common package), with the stamina to pay for it.
   *
   * The server echoes every player's sprint state back in their movement
   * events, but that costs a round trip; for the character this client
   * controls the prediction is the freshest source, like the crouch state.
   * It is written from the input loop and read from the frame loop via
   * getState() — never subscribed to — so sprinting does not re-render the
   * scene.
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
