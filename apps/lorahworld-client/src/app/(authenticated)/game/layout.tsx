"use client";

import type { PropsWithChildren, ReactElement } from "react";
import GameConnectionSettingsProvider from "./game-connection-settings-provider";
import GameLoadingStateProvider from "./game-loading-state-provider";
import ActiveUserUidProvider from "./active-user-uid-provider";
import GameServerConnectionManager from "./game-server-connection-manager";
import GameServerSavedUsernameWatcher from "./GameServerSavedUsernameWatcher";

export default function GameServerConnectionProviders(
  { children }: PropsWithChildren
): ReactElement {
  return (
    <GameLoadingStateProvider>
      <ActiveUserUidProvider>
        <GameConnectionSettingsProvider>
          <GameServerConnectionManager>
            {children}
            <GameServerSavedUsernameWatcher />
          </GameServerConnectionManager>
        </GameConnectionSettingsProvider>
      </ActiveUserUidProvider>
    </GameLoadingStateProvider>
  )
}
