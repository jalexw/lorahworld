"use client";

import { useEffect } from "react";
import type { AnnounceQuestLogEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useQuestLogStore from "@/stores/useQuestLogStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { questLogChime } from "@/game/quests/quest-log-changes";

/**
 * Mirrors the local player's `questLog` into the quest log store (the
 * tracker and the villagers' markers read it), with a chime when a quest is
 * taken on or handed in — not for the log that arrives on joining a world.
 */
export default function useHandleQuestEvents(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onQuestLog(event: AnnounceQuestLogEvent): void {
      if (cancel) return;
      const store = useQuestLogStore.getState();
      const next = { active: event.active, completed: event.completed };
      const chime = store.synced ? questLogChime(store.log, next) : null;
      store.setLog(next);
      if (chime) {
        playSoundEffect(chime);
      }
    }

    connection.io.on("questLog", onQuestLog);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("questLog", onQuestLog);
    };
  }, [connectionRef]);
}
