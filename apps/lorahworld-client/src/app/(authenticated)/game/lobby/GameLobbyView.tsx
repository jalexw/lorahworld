"use client";

import { Button, cn, LoadingPage } from "@schemavaults/ui";
import { Globe2, Play, Unplug } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, type ReactElement } from "react";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { Character } from "@/lib/Character";
import GameServerPlayerList from "./GameServerPlayerList";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useIsActiveUserAdmin from "@/hooks/useIsActiveUserAdmin";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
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
 * Link to the admin worlds page, shown only when the server flags the active
 * user as an admin. Display-only gating: the page's `queryWorlds` command is
 * refused server-side for everyone else.
 */
function WorldsAdminLink(): ReactElement | null {
  const isAdmin: boolean | null = useIsActiveUserAdmin();

  if (!isAdmin) {
    return null;
  }

  return (
    <Link href="/game/worlds" className="flex flex-col items-stretch">
      <Button
        variant="outline"
        className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
      >
        <Globe2 className="h-4 w-4" /> Manage Worlds
      </Button>
    </Link>
  );
}

function DisconnectFromServerButton(): ReactElement {
  const router = useRouter();
  const connectionRef = useGameServerConnectionRef();

  const onDisconnect = useCallback((): void => {
    // Close the socket before navigating: /connect lives outside the /game
    // layout, so the connection manager unmounts without ever hanging up on
    // the server otherwise.
    connectionRef.current?.disconnect();
    router.push("/connect");
  }, [connectionRef, router]);

  return (
    <Button
      variant="outline"
      className="w-full hover:cursor-pointer flex flex-row gap-2 flex-nowrap"
      onClick={onDisconnect}
    >
      <Unplug className="h-4 w-4" /> Disconnect from Server
    </Button>
  );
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
        <JoinGameButton />
        <WorldsAdminLink />
        <DisconnectFromServerButton />
      </section>
      <section id="character-select-section" className={cn(
        "flex flex-col justify-start gap-2 p-2"
      )}>
        <CharacterSelect />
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
