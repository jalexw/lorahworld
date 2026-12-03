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
import GameServerPlayerListWatcher from "./GameServerPlayerListWatcher";
import GameServerPartyWatcher from "./GameServerPartyWatcher";
import GameCodePrefetcher from "./GameCodePrefetcher";
import ServerShutdownGate from "./ServerShutdownGate";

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
              {/* The server shutting down under the player swaps whatever
                  page they are on for the shutdown screen. */}
              <ServerShutdownGate>{children}</ServerShutdownGate>
              <GameServerCharactersWatcher />
              {/* Chat is subscribed for the whole connection, not just in-game,
                  so the lobby pages see it too. */}
              <GameServerChatWatcher />
              {/* Who is online (and where), kept current for the whole
                  connection: the lobby's list, the in-game player list,
                  the chat's name completion. */}
              <GameServerPlayerListWatcher />
              {/* The local player's party and the invitations out to them,
                  with the party's chat: heard in the lobby too. */}
              <GameServerPartyWatcher />
              {/* Admin status is read off that list, for the dashboard's
                  admin links and the chat's /help. */}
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
