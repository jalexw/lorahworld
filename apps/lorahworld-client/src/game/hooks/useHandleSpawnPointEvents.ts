"use client";

import { useEffect } from "react";
import { useToast } from "@schemavaults/ui";
import type { AnnounceSpawnPointUpdatedEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useSpawnPointStore from "@/stores/useSpawnPointStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";

/**
 * Mirrors the local player's `spawnPointUpdated` into the spawn point store
 * (the bed hint reads it), and says so: a lullaby chime and a toast when a
 * bed is made their spawn point, a toast when they wake to find it gone.
 * The one that arrives on joining a world says nothing.
 */
export default function useHandleSpawnPointEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onSpawnPointUpdated(event: AnnounceSpawnPointUpdatedEvent): void {
      if (cancel) return;
      useSpawnPointStore.getState().setSpawnPoint(event.position);
      if (event.reason === "set") {
        playSoundEffect("spawn_point_set");
        toast({
          title: "Spawn point set",
          description: "When you fall in this world, you'll wake beside this bed.",
        });
      } else if (event.reason === "bed_missing") {
        toast({
          title: "Your bed is gone",
          description: "It was missing, so you woke at the world's spawn. Make another bed yours to wake there.",
        });
      }
    }

    connection.io.on("spawnPointUpdated", onSpawnPointUpdated);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("spawnPointUpdated", onSpawnPointUpdated);
    };
  }, [connectionRef, toast]);
}
