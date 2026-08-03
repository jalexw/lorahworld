"use client";

import useGameServerPlayerList, { type IConnectedPlayer } from "@/hooks/useGameServerPlayerList";
import { cn, Spinner } from "@schemavaults/ui";
import type { ReactElement } from "react";

export interface GameServerPlayerListProps {
  containerClassName?: string;
}

export default function GameServerPlayerList({ containerClassName }: GameServerPlayerListProps): ReactElement {
  const players: readonly IConnectedPlayer[] | null = useGameServerPlayerList();

  if (players === null || players.length === 0) {
    return (
      <div className={cn(
        "flex",
        "items-center justify-center",
        containerClassName
      )}>
        <Spinner />
      </div>
    )
  }

  return (
    <ul className={cn(
      "flex flex-col flex-nowrap",
      "justify-start items-stretch",
      "gap-2",
      "p-2",
      containerClassName
    )}>
      {
        players.map((player: IConnectedPlayer): ReactElement => {
          const hasCharacterSelected: boolean = typeof player.character_name === 'string' && player.character_name.length > 0;
          return (
            <li key={player.uid} className={cn("w-full", "rounded-md", "bg-card", "border-border")}>
              <p className={cn(
                "font-medium"
              )}>
                {hasCharacterSelected ? player.character_name : "<no character selected>"}
              </p>
              <p className="text-sm font-light">{player.uid}</p>
            </li>
          )
        })
      }
    </ul>
  )
}
