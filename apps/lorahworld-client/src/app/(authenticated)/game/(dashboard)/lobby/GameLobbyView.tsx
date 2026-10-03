"use client";

import { useEffect, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { cn, LoadingPage } from "@schemavaults/ui";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { Character } from "@/lib/Character";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import useMyCharactersStore from "@/hooks/useMyCharactersStore";
import { GameServerChatPanel } from "@/components/game-server-chat";
import GameServerPlayerList from "./GameServerPlayerList";
import SelectedCharacterCard from "./SelectedCharacterCard";
import {
  FIRST_JOIN_WELCOME_HREF,
  resolveLobbyEntry,
  type LobbyEntry,
} from "./lobby-entry";

export interface GameLobbyProps {
  config: LorahworldServerConfig;
}

/**
 * The lobby page inside the dashboard: server info, who is online and the
 * character you will join as on one side, the server chat on the other.
 * Managing characters has its own page (`/game/characters`); navigation and
 * leaving the server live in the dashboard's sidebar.
 */
function GameLobby({ config }: GameLobbyProps): ReactElement {
  return (
    <div
      className={cn("w-full p-4", "grid grid-cols-1 gap-4 lg:grid-cols-2")}
    >
      <section
        id="game-server-info-section"
        className={cn("flex flex-col", "justify-start items-stretch", "gap-4")}
      >
        <div className="flex-shrink-0">
          <h1 className="font-display font-bold text-2xl tracking-wide">{config.server_name}</h1>
          <h2 className="font-light text-muted-foreground">
            {config.api_server_id}
          </h2>
        </div>
        <SelectedCharacterCard />
        <GameServerPlayerList containerClassName="grow" />
      </section>
      <section id="game-server-chat-section" className="flex flex-col">
        <GameServerChatPanel className="h-80 grow lg:h-auto lg:min-h-[28rem]" />
      </section>
    </div>
  );
}

export default function GameLobbyView(): ReactElement {
  const config: LorahworldServerConfig | null = useGameServerConfig();
  const characters: readonly Character[] | null = useMyCharactersStore(
    (store) => store.characters,
  );
  const entry: LobbyEntry = resolveLobbyEntry(characters);
  const router = useRouter();

  // A player with no characters is on the server for the first time: walk
  // them through the welcome flow instead of dropping them in the lobby.
  useEffect((): void => {
    if (entry === "welcome") {
      router.replace(FIRST_JOIN_WELCOME_HREF);
    }
  }, [entry, router]);

  if (!config) {
    return <LoadingPage message="Loading game server config..." />;
  }
  if (entry === "loading") {
    return <LoadingPage message="Loading your characters..." />;
  }
  if (entry === "welcome") {
    return <LoadingPage message="Welcome! Setting up your first character..." />;
  }

  return <GameLobby config={config} />;
}
