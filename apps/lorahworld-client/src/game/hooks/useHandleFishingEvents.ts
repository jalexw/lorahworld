"use client";

import { useEffect } from "react";
import { useToast } from "@schemavaults/ui";
import type { AnnounceFishingLineUpdatedEvent } from "@lorahworld/common/SocketEvents";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getFishingCatchDefinition } from "@lorahworld/common/Fishing";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import useFishingLinesStore from "@/stores/useFishingLinesStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import { requestWaterSplash } from "@/game/world/water/water-splash-requests";

/** The server's tick rate when its config has not arrived (the default world's). */
const FALLBACK_TICKRATE = 40;

/**
 * Mirrors every `fishingLineUpdated` in the world into the fishing lines
 * store (the float and line renderer, the rod and the controls read it),
 * splashes the water where a fish bites, and — for the local player's own
 * line — says what happened: the splash of a bite, the chime and a toast
 * for a catch, a sigh for a fish that got away, a toast for a snapped
 * line.
 */
export default function useHandleFishingEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();
  const { toast } = useToast();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onFishingLineUpdated(event: AnnounceFishingLineUpdatedEvent): void {
      if (cancel) return;
      const tickrate: number = useGameServerConfigStore.getState().gameConfig?.tickrate ?? FALLBACK_TICKRATE;
      useFishingLinesStore.getState().applyUpdate(event, tickrate);
      if (event.reason === "bite" && event.line) {
        const [x, level, z] = event.line.float_position;
        requestWaterSplash({ x, z, level, strength: 0.6 });
      }
      if (event.uid !== uid) {
        return;
      }
      switch (event.reason) {
        case "bite":
          playSoundEffect("fish_bite");
          return;
        case "caught": {
          playSoundEffect("fish_caught");
          if (event.catch) {
            const name: string = getFishingCatchDefinition(event.catch.catch_id).display_name;
            toast({
              title: `You caught ${event.catch.quantity > 1 ? `${event.catch.quantity} × ${name}` : name}!`,
              description: getItemTypeDefinition(event.catch.item_type_id).description,
            });
          }
          return;
        }
        case "escaped":
          playSoundEffect("fish_escaped");
          return;
        case "snapped":
          toast({
            title: "Your line snapped",
            description: "You went too far from your float. Cast again by the water.",
          });
          return;
        default:
          return;
      }
    }

    function onPlayerLeft(event: { uid: string }): void {
      if (cancel) return;
      useFishingLinesStore.getState().removeLine(event.uid);
    }

    connection.io.on("fishingLineUpdated", onFishingLineUpdated);
    connection.io.on("playerLeft", onPlayerLeft);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("fishingLineUpdated", onFishingLineUpdated);
      connection.io.off("playerLeft", onPlayerLeft);
    };
  }, [connectionRef, uid, toast]);
}
