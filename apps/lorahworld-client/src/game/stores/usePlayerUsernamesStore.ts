"use client";

import { create } from "zustand";
import isValidUuid from "@/lib/isValidUuid";

export interface PlayerUsernamesStoreState {
  // User ID => Username
  usernames: Record<string, string | undefined>;

  // Actions
  setPlayerUsername: (
    uid: string,
    appearance: string,
  ) => void;
}

export const usePlayerUsernamesStore = create<PlayerUsernamesStoreState>(
  (set, get) => ({
    usernames: {},

    setPlayerUsername: (
      uid: string,
      username: string,
    ) =>
    {
      if (!isValidUuid(uid)) {
        throw new TypeError(
          "Expected first argument to setPlayerUsername to be a valid user ID!",
          { cause: `Bad UUID: '${uid}'` }
        );
      }

      return set((state: PlayerUsernamesStoreState) => {
        state.usernames[uid] = username;
        return state;
      });
    }
  }),
);

export default usePlayerUsernamesStore;
