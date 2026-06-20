"use client";

import { create } from "zustand";

interface IUsernameStoreState {
  username: string | undefined;
}

interface IUsernameStoreActions {
  setUsername(username: string): void;
}

interface IUsernameStore extends IUsernameStoreState, IUsernameStoreActions {}

const useMyUsernameStore =
  create<IUsernameStore>()(
    (set, get) => ({
      username: undefined,
      setUsername: (username: string): void => {
        set({ username });
      },
    }),
  );

export { useMyUsernameStore, useMyUsernameStore as default };
