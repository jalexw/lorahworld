"use client";

import { Button, cn, LoadingPage } from "@schemavaults/ui";
import { Play } from "lucide-react";
import Link from "next/link";
import type { ReactElement } from "react";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { Character } from "@/lib/Character";
import GameServerPlayerList from "./GameServerPlayerList";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import { GameServerChatPanel } from "@/components/game-server-chat";
import CharacterSelect from "./CharacterSelect";

export interface GameLobbyProps {
  config: LorahworldServerConfig
}

function JoinGameButton(): ReactElement {
  const selectedCharacter: Character | null = useSelectedCharacterStore(
    (store) => store.character,
  );

  if (!selectedCharacter) {
    return (
      <Button disabled>
        <Play className="h-4 w-4" /> Select a character to join
      </Button>
    );
  }

  return (
    <Link href="/game/play" className="flex flex-col items-stretch">
      <Button className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap">
        <Play className="h-4 w-4" /> Join game as {selectedCharacter.name}
      </Button>
    </Link>
  );
}

/**
 * The lobby page inside the dashboard: server info, who is online and the way
 * into the game on one side, character selection on the other, and the server
 * chat underneath. Navigation (the character editor, the admin worlds page)
 * and leaving the server live in the dashboard's sidebar.
 */
function GameLobby(
  { config }: GameLobbyProps
): ReactElement {
  return (
    <div className={cn(
      "w-full p-4",
      "grid grid-cols-1 gap-4 lg:grid-cols-2"
    )}>
      <section
        id="game-server-info-section"
        className={cn("flex flex-col", "justify-start items-stretch", "gap-4")}
      >
        <div className="flex-shrink-0">
          <h1 className="font-bold text-2xl">{config.server_name}</h1>
          <h2 className="font-light text-muted-foreground">{config.api_server_id}</h2>
        </div>
        <GameServerPlayerList containerClassName="grow" />
        <JoinGameButton />
      </section>
      <section id="character-select-section" className={cn(
        "flex flex-col justify-start gap-2"
      )}>
        <CharacterSelect />
      </section>
      <section id="game-server-chat-section" className="lg:col-span-2">
        <GameServerChatPanel className="h-80" />
      </section>
    </div>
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
