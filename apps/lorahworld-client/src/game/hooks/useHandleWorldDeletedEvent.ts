"use client";

// useHandleWorldDeletedEvent.ts
//
// Returns the player to the lobby when the world they are playing in is
// deleted by an admin. The server sends `worldDeleted` only to the deleted
// world's room, so receiving it at all means "your world no longer exists" —
// leaving /game/play then runs the normal leave/cleanup effects (the server
// has already dropped this socket's world association, so the departing
// playerLeave is a harmless no-op there).

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@schemavaults/ui";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import type { AnnounceWorldDeletedEvent } from "@lorahworld/common/SocketEvents";

function useHandleWorldDeletedEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onWorldDeleted(event: AnnounceWorldDeletedEvent): void {
      if (cancel) {
        return;
      }
      console.warn(
        `Kicked from world '${event.world}': ${event.reason}`,
      );
      toast({
        title: "Kicked back to the lobby",
        description: event.reason,
        variant: "destructive",
      });
      router.push("/game/lobby");
    }

    connection.io.on("worldDeleted", onWorldDeleted);

    return (): void => {
      cancel = true;
      connection.io.off("worldDeleted", onWorldDeleted);
    };
  }, [connectionRef, router, toast]);
}

export { useHandleWorldDeletedEvent, useHandleWorldDeletedEvent as default };
