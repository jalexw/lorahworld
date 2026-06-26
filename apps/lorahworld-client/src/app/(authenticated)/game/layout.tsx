"use client";

import type { PropsWithChildren, ReactElement } from "react";
import GameConnectionSettingsProvider from "./game-connection-settings-provider";
import GameLoadingStateProvider from "./game-loading-state-provider";
import ActiveUserUidProvider from "./active-user-uid-provider";
import GameServerApiServerIdProvider from "./game-server-api-server-id-provider";
import GameServerConnectionManager from "./game-server-connection-manager";
import GameServerSavedUsernameWatcher from "./GameServerSavedUsernameWatcher";

export default function GameServerConnectionProviders(
  { children }: PropsWithChildren
): ReactElement {
  return (
    <GameLoadingStateProvider>
      <ActiveUserUidProvider>
        <GameConnectionSettingsProvider>
          <GameServerApiServerIdProvider>
            <GameServerConnectionManager>
              {children}
              <GameServerSavedUsernameWatcher />
            </GameServerConnectionManager>
          </GameServerApiServerIdProvider>
        </GameConnectionSettingsProvider>
      </ActiveUserUidProvider>
    </GameLoadingStateProvider>
  )
}
