"use client";

import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import { useEffect, useEffectEvent, useRef } from "react";
import type { AnnounceServerConfigEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";

type UnsubscribeFn = () => void;

export default function useGameServerConfig(): LorahworldServerConfig | null {
  const connectionRef = useGameServerConnectionRef();
  const lastUpdateTime = useRef<number | null>(null);
  const { gameConfig, saveGameConfig } = useGameServerConfigStore();

  const onServerConfigEventReceived = useEffectEvent((e: AnnounceServerConfigEvent): void => {
    if (e.type !== 'serverConfig') {
      throw new TypeError("Expected event type to be 'serverConfig' for this handler!", {
        cause: e.type
      });
    }
    if (typeof lastUpdateTime.current === 'number') {
      if (e.server_timestamp >= lastUpdateTime.current) {
        lastUpdateTime.current = e.server_timestamp;
        saveGameConfig(e.config);
        return;
      }
    } else {
      lastUpdateTime.current = e.server_timestamp;
      saveGameConfig(e.config);
      return;
    }
  })

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;

    connection.io.on('serverConfig', onServerConfigEventReceived);

    connection.queryServerConfig();

    const unsubscribe: UnsubscribeFn = (): void => {
      connection.io.off('serverConfig', onServerConfigEventReceived);
      return;
    }
    return unsubscribe;
  }, [])

  return gameConfig;
}
