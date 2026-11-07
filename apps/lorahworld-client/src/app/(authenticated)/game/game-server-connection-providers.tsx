"use client";

import type { PropsWithChildren, ReactElement } from "react";
import GameConnectionSettingsProvider from "./game-connection-settings-provider";
import GameLoadingStateProvider from "./game-loading-state-provider";
import ActiveUserUidProvider from "./active-user-uid-provider";
import GameServerApiServerIdProvider from "./game-server-api-server-id-provider";
import GameServerConnectionManager from "./game-server-connection-manager";
import GameServerCharactersWatcher from "./GameServerCharactersWatcher";
import GameServerChatWatcher from "./GameServerChatWatcher";
import GameServerAdminStatusWatcher from "./GameServerAdminStatusWatcher";
import GameCodePrefetcher from "./GameCodePrefetcher";

export default function GameServerConnectionProviders(
  { children }: PropsWithChildren
): ReactElement {
  return (
    <GameLoadingStateProvider>
      {/* Connection settings must load before the uid provider so insecure
          dev mode can source the manually-set uid from them. */}
      <GameConnectionSettingsProvider>
        <ActiveUserUidProvider>
          <GameServerApiServerIdProvider>
            <GameServerConnectionManager>
              {children}
              <GameServerCharactersWatcher />
              {/* Chat is subscribed for the whole connection, not just in-game,
                  so the lobby pages see it too. */}
              <GameServerChatWatcher />
              {/* Admin status is read once per connection, for the
                  dashboard's admin links and the chat's /help. */}
              <GameServerAdminStatusWatcher />
              {/* The game's code downloads while the player is still in the lobby */}
              <GameCodePrefetcher />
            </GameServerConnectionManager>
          </GameServerApiServerIdProvider>
        </ActiveUserUidProvider>
      </GameConnectionSettingsProvider>
    </GameLoadingStateProvider>
  )
}
