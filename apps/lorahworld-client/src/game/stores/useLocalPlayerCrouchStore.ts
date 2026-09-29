"use client";

import { create } from "zustand";

export interface ILocalPlayerCrouchStore {
  /**
   * Whether the local player is crouching right now: holding the crouch
   * key, or held down by a ceiling too low to stand up under (the
   * prediction engine's `isPlayerCrouching`).
   *
   * The server echoes every player's crouch state back in their movement
   * events, but that costs a round trip; for the character this client
   * controls the input and the prediction are the freshest source, exactly
   * like the locally predicted velocity. It is written from the input loop and read
   * from the frame loop via getState() — never subscribed to — so crouching
   * does not re-render the scene.
   */
  crouching: boolean;
  setCrouching: (crouching: boolean) => void;
}

export const useLocalPlayerCrouchStore = create<ILocalPlayerCrouchStore>(
  (set, get) => ({
    crouching: false,
    setCrouching: (crouching: boolean) => {
      if (get().crouching === crouching) {
        return;
      }
      set({ crouching });
    },
  }),
);

export default useLocalPlayerCrouchStore;
