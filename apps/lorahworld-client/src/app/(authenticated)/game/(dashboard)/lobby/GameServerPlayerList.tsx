"use client";

import useGameServerPlayerList, { type IConnectedPlayer } from "@/hooks/useGameServerPlayerList";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type { Character } from "@/lib/Character";
import CharacterHeadshot from "@/components/character-headshot";
import { describeWorld } from "@/game/hud/players/player-list";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { Badge, cn, Spinner } from "@schemavaults/ui";
import type { ReactElement } from "react";

export interface GameServerPlayerListProps {
  containerClassName?: string;
}

function PlayerListItem({
  player,
  isActiveUser,
  /**
   * Character to fall back on when the server does not know of one for this
   * player yet. Only set for the active user, whose lobby selection we know
   * locally before they have joined the world with it.
   */
  fallbackCharacter,
}: {
  player: IConnectedPlayer;
  isActiveUser: boolean;
  fallbackCharacter?: Character | null;
}): ReactElement {
  const characterName: string | undefined =
    typeof player.character_name === "string" && player.character_name.length > 0
      ? player.character_name
      : (fallbackCharacter?.name ?? undefined);
  const hasCharacterSelected: boolean =
    typeof characterName === "string" && characterName.length > 0;
  const appearance: PlayerAppearanceDefinition | null =
    player.character_appearance ?? fallbackCharacter?.appearance ?? null;

  return (
    <li
      className={cn(
        "w-full",
        "flex flex-row items-center justify-between gap-2",
        "rounded-md border p-2",
        isActiveUser ? "border-primary bg-accent" : "border-border bg-card",
      )}
    >
      <div className="flex min-w-0 flex-row items-center gap-2">
        <CharacterHeadshot
          appearance={hasCharacterSelected ? appearance : null}
          characterName={characterName ?? null}
        />
        <div className="flex min-w-0 flex-col">
          <div className="flex min-w-0 flex-row items-center gap-2">
            <p className="truncate font-medium">
              {hasCharacterSelected ? characterName : "<no character selected>"}
            </p>
            {player.is_admin && (
              <Badge variant="destructive" className="shrink-0">
                Admin
              </Badge>
            )}
          </div>
          <p className="truncate text-sm font-light">
            {player.world
              ? `In ${describeWorld(player.world)}`
              : player.character_name
                ? "Playing"
                : "In the lobby"}
            <span className="text-muted-foreground">{` · ${player.uid}`}</span>
          </p>
        </div>
      </div>
      {isActiveUser && <Badge className="shrink-0">YOU</Badge>}
    </li>
  );
}

export default function GameServerPlayerList({ containerClassName }: GameServerPlayerListProps): ReactElement {
  const players: readonly IConnectedPlayer[] | null = useGameServerPlayerList();
  const activeUserUid: string = useActiveUserUid();
  // The server only knows about a character once the player joins the world
  // with it, so show the active user the character they picked in the lobby.
  const selectedCharacter: Character | null = useSelectedCharacterStore(
    (store) => store.character,
  );

  return (
    <section className={cn("flex flex-col gap-2", containerClassName)}>
      <h3 className="font-medium">
        Players online{players && players.length > 0 ? ` (${players.length})` : ""}
      </h3>
      <div className={cn("grow", "rounded-md border border-border", "p-2")}>
        {players === null || players.length === 0 ? (
          <div className={cn("flex h-full", "items-center justify-center")}>
            <Spinner />
          </div>
        ) : (
          <ul
            className={cn(
              "flex flex-col flex-nowrap",
              "justify-start items-stretch",
              "gap-2",
            )}
          >
            {players.map((player: IConnectedPlayer): ReactElement => {
              const isActiveUser: boolean = player.uid === activeUserUid;
              return (
                <PlayerListItem
                  key={player.uid}
                  player={player}
                  isActiveUser={isActiveUser}
                  fallbackCharacter={isActiveUser ? selectedCharacter : null}
                />
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
