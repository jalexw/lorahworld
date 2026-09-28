"use client";

// useHandleWorldDeletedEvent.ts
//
// Handles the world the player is playing in being deleted by an admin. The
// server sends `worldDeleted` to each kicked socket once the deletion has
// fully completed, and the event names a destination:
//
//   - `lobby` — the world is gone for good; return to the lobby.
//   - `world` — there is somewhere to keep playing (the regenerated default
//     world): leave-and-rejoin in place by bumping the rejoin generation the
//     play page keys its subtree on. The remount runs the normal leave
//     cleanup and joins from scratch, so the player rides a loading screen
//     into the fresh world instead of being dropped at the lobby.
//
// Either way the world-scoped stores are cleared first: a regenerated world
// reuses the deleted world's id, so stale terrain, blocks, mobs and players
// cached from the old world would otherwise bleed into the new one (whether
// the rejoin happens now or later from the lobby).
//
// The server has already dropped this socket's world association, so the
// departing playerLeave the leave cleanup sends is a harmless no-op there.

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@schemavaults/ui";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import useTerrainStore from "@/stores/useTerrainStore";
import { useBlocksStore } from "@/stores/useBlocksStore";
import useMobsStore from "@/stores/useMobsStore";
import useProjectilesStore from "@/stores/useProjectilesStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useDroppedItemsStore from "@/stores/useDroppedItemsStore";
import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useLocalPlayerBowStore from "@/stores/useLocalPlayerBowStore";
import useWorldRejoinStore from "@/stores/useWorldRejoinStore";
import type { AnnounceWorldDeletedEvent } from "@lorahworld/common/SocketEvents";

/**
 * Forget everything cached about the world this client was playing in.
 * Shared with useHandleWorldSwappedEvent — a world swap leaves a world just
 * as thoroughly as that world being deleted does.
 */
export function clearWorldScopedStores(): void {
  useTerrainStore.getState().clearTerrain();
  useBlocksStore.getState().clearBlocks();
  useMobsStore.getState().clearMobs();
  useProjectilesStore.getState().clearProjectiles();
  usePlayerMovementsStore.getState().clearAllPlayerMovements();
  useDroppedItemsStore.getState().clearDroppedItems();
  // Inventories live in the world's game state; the next join's snapshot
  // (empty for now) replaces this one
  useInventoryStore.getState().clearInventory();
  // Likewise the skill progress (the next join's snapshot brings it back,
  // not as a level up) and any bow left drawn
  useSkillsStore.getState().clearSkills();
  useLocalPlayerBowStore.getState().reset();
}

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
      console.warn(`Kicked from world '${event.world}': ${event.reason}`);
      clearWorldScopedStores();
      if (event.destination.kind === "world") {
        toast({
          title: `Moving to world '${event.destination.world}'`,
          description: event.reason,
        });
        useWorldRejoinStore.getState().requestWorldRejoin();
        return;
      }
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
