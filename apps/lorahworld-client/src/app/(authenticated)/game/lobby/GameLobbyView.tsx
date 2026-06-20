"use client";

import { Button, cn, LoadingPage } from "@schemavaults/ui";
import { Caravan, Play } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import GameServerPlayerList from "./GameServerPlayerList";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import SelectUsernameInput from "./SelectUsernameInput";

export interface GameLobbyProps {
  config: LorahworldServerConfig
}

function GameLobby(
  { config }: GameLobbyProps
): ReactElement {
  return (
    <main className={cn(
      "w-screen min-h-dvh",
      "p-2 md:p-4",
      "max-lg:flex max-lg:flex-col max-lg:justify-start max-lg:items-stretch",
      "lg:grid lg:grid-cols-1 lg:grid-rows-2"
    )}>
      <section id="game-server-info-section" className={cn("flex flex-col","justify-start items-stretch","gap-2 p-2")}>
        <div className="flex-shrink-0">
          <h1 className="font-bold text-lg">{config.server_name}</h1>
          <h2 className="font-light">{config.api_server_id}</h2>
        </div>
        <GameServerPlayerList containerClassName="grow" />
        <Button>
          <Play className="h-4 w-4" /> Join Game
        </Button>
      </section>
      <section id="player-info-section" className={cn(
        "flex flex-col justify-start"
      )}>
        <SelectUsernameInput />
        <Link href="/game/character-editor">
          <Button className="flex flex-row gap-2 items-center"><Caravan /> Character Editor</Button>
        </Link>
      </section>

    </main>
  )
}

export default function GameLobbyView(): ReactElement {
  const config: LorahworldServerConfig | null = useGameServerConfig();

  if (!config) {
    return (
      <LoadingPage message="Loading game server config..." />
    );
  }

  return (
    <GameLobby config={config} />
  );
}
