"use client";

import useGameServerPlayerList, { type IConnectedPlayer } from "@/hooks/useGameServerPlayerList";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { Badge, cn, Spinner } from "@schemavaults/ui";
import type { ReactElement } from "react";

export interface GameServerPlayerListProps {
  containerClassName?: string;
}

function PlayerListItem({
  player,
  isActiveUser,
}: {
  player: IConnectedPlayer;
  isActiveUser: boolean;
}): ReactElement {
  const hasCharacterSelected: boolean =
    typeof player.character_name === "string" && player.character_name.length > 0;

  return (
    <li
      className={cn(
        "w-full",
        "flex flex-row items-center justify-between gap-2",
        "rounded-md border p-2",
        isActiveUser ? "border-primary bg-accent" : "border-border bg-card",
      )}
    >
      <div className="flex min-w-0 flex-col">
        <p className="font-medium">
          {hasCharacterSelected ? player.character_name : "<no character selected>"}
        </p>
        <p className="truncate text-sm font-light">{player.uid}</p>
      </div>
      {isActiveUser && <Badge className="shrink-0">YOU</Badge>}
    </li>
  );
}

export default function GameServerPlayerList({ containerClassName }: GameServerPlayerListProps): ReactElement {
  const players: readonly IConnectedPlayer[] | null = useGameServerPlayerList();
  const activeUserUid: string = useActiveUserUid();

  return (
    <section className={cn("flex flex-col gap-2", containerClassName)}>
      <h3 className="font-medium">Players online</h3>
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
            {players.map(
              (player: IConnectedPlayer): ReactElement => (
                <PlayerListItem
                  key={player.uid}
                  player={player}
                  isActiveUser={player.uid === activeUserUid}
                />
              ),
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
