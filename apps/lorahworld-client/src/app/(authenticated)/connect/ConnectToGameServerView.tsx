"use client";

import type { ReactElement } from "react";
import GameServerConnectionForm from "@/components/game-server-connection-form";
import getDefaultServerAddress from "@/lib/DefaultGameServerAddress";

export default function ConnectToGameServerView(): ReactElement {
  return (
    <main className="flex flex-col items-center justify-start gap-4 md:gap-6 lg:gap-8">
      <h1 className="text-4xl font-bold py-8">@lorahworld/client</h1>

      <GameServerConnectionForm
        default_game_server_url={getDefaultServerAddress()}
        play_game_route="/game/play"
      />
    </main>
  )
}
