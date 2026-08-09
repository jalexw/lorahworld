"use client";

import {
  forgetGameServerPassword,
  rememberGameServerPassword,
  type RememberedGameServerPasswords,
} from "@/lib/RememberedGameServerPasswords";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface IRememberedGameServerPasswordsStoreState {
  /**
   * Game server passwords the player asked us to remember, keyed by
   * normalized server URL (see `normalizeGameServerUrlKey`).
   */
  passwords: RememberedGameServerPasswords;
}

export interface IRememberedGameServerPasswordsStoreActions {
  /** Remember (or, for a blank password, forget) a server's password. */
  rememberPassword(game_server_url: string, password: string | undefined): void;
  /** Forget a server's password — "Remember password?" was left unchecked. */
  forgetPassword(game_server_url: string): void;
  /** Forget every remembered password. */
  clearRememberedPasswords(): void;
}

interface IRememberedGameServerPasswordsStore
  extends IRememberedGameServerPasswordsStoreState,
    IRememberedGameServerPasswordsStoreActions {}

const rememberedGameServerPasswordsLocalStorageKey =
  "remembered-game-server-passwords" as const satisfies string;

const useRememberedGameServerPasswordsStore =
  create<IRememberedGameServerPasswordsStore>()(
    persist(
      (set) => ({
        passwords: {},
        rememberPassword: (
          game_server_url: string,
          password: string | undefined,
        ): void => {
          set((state) => ({
            passwords: rememberGameServerPassword(
              state.passwords,
              game_server_url,
              password,
            ),
          }));
        },
        forgetPassword: (game_server_url: string): void => {
          set((state) => ({
            passwords: forgetGameServerPassword(
              state.passwords,
              game_server_url,
            ),
          }));
        },
        clearRememberedPasswords: (): void => {
          set({ passwords: {} });
        },
      }),
      {
        name: rememberedGameServerPasswordsLocalStorageKey,
        version: 1,
        partialize: (state: IRememberedGameServerPasswordsStore) => ({
          passwords: state.passwords,
        }),
      },
    ),
  );

export {
  useRememberedGameServerPasswordsStore,
  useRememberedGameServerPasswordsStore as default,
  rememberedGameServerPasswordsLocalStorageKey,
};
