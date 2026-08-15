"use client";

import { useEffect } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import type { AnnounceWorldPlayerListEvent } from "@lorahworld/common/SocketEvents";
import usePlayerAppearancesStore from "@/stores/usePlayerAppearancesStore";
import usePlayerCharacterNamesStore from "@/stores/usePlayerCharacterNamesStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";

/**
 * Keeps the per-player stores in sync with the world's player list, which the
 * server broadcasts whenever a player joins or leaves the world.
 *
 * Seeding names and appearances from the list is what lets a client that
 * joined *late* render the players already in the world: their
 * `playerJoinedWorld` announcements (the other carrier of appearances) were
 * broadcast before this client connected. The list also prunes movement/state
 * entries for players no longer in the world, as a backstop to the
 * `playerLeft` cleanup (e.g. a rejoin into a world left earlier, where stale
 * entries would otherwise render ghosts).
 */
export default function useHandleWorldPlayerListEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const localUid: string = useActiveUserUid();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onWorldPlayerList(event: AnnounceWorldPlayerListEvent): void {
      if (cancel) return;
      if (event.type !== "worldPlayerList") {
        throw new TypeError(
          "Expected event 'type' to be 'worldPlayerList' for this handler!",
          { cause: event.type },
        );
      }

      const { setPlayerCharacterName } =
        usePlayerCharacterNamesStore.getState();
      const { setPlayerAppearance } = usePlayerAppearancesStore.getState();
      const listedUids = new Set<string>();
      for (const player of event.players) {
        listedUids.add(player.uid);
        setPlayerCharacterName(player.uid, player.character_name);
        setPlayerAppearance(player.uid, player.character_appearance);
      }

      // Players with movement data in this event's world that the list no
      // longer names have left it. Never the controlled player: their own
      // teardown owns that entry.
      const movements = usePlayerMovementsStore.getState();
      for (const [uid, movement] of Object.entries(
        movements.player_positions,
      )) {
        if (uid === localUid) continue;
        if (movement.world !== event.world) continue;
        if (listedUids.has(uid)) continue;
        movements.clearPlayerMovement(uid);
        usePlayerStatesStore.getState().clearPlayerState(uid);
      }
    }

    connection.io.on("worldPlayerList", onWorldPlayerList);

    return (): void => {
      cancel = true;
      connection.io.off("worldPlayerList", onWorldPlayerList);
    };
  }, [localUid]);
}
