"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface IConnectedPlayer {
  uid: string;
  character_id?: string | undefined;
  character_name?: string | undefined;
  /** How the character looks, so the lobby can draw the player's headshot. */
  character_appearance?: PlayerAppearanceDefinition | undefined;
  /** Whether the server considers this player an admin, so the lobby can badge them. */
  is_admin: boolean;
}

type UnsubscribeFn = () => void;

export default function useGameServerPlayerList(): readonly IConnectedPlayer[] | null {
  const connectionRef = useGameServerConnectionRef();
  const [playersList, setPlayers] = useState<readonly IConnectedPlayer[] | null>(null);
  const lastUpdateTime = useRef<number | null>(null);

  const onServerListEventReceived: (e: AnnounceServerPlayerListEvent) => void = useEffectEvent(
    (e: AnnounceServerPlayerListEvent): void => {
      if (e.type !== 'serverPlayerList') {
        throw new TypeError("Expected event type to be 'serverPlayerList' for this handler!", {
          cause: e.type
        });
      }
      if (typeof lastUpdateTime.current === 'number') {
        if (e.server_timestamp >= lastUpdateTime.current) {
          setPlayers(e.players);
          lastUpdateTime.current = e.server_timestamp;
          return;
        }
      } else {
        setPlayers(e.players);
        lastUpdateTime.current = e.server_timestamp;
        return;
      }
    }
  );

  useEffect((): void | UnsubscribeFn => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;

    connection.io.on('serverPlayerList', onServerListEventReceived);

    connection.queryServerPlayerList();

    const unsubscribe: UnsubscribeFn = (): void => {
      connection.io.off('serverPlayerList', onServerListEventReceived);
      return;
    }
    return unsubscribe;
  }, []);

  return playersList;
}
