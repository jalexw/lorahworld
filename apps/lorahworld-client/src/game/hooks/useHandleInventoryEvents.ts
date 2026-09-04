"use client";

import { useEffect } from "react";
import type {
  AnnounceDroppedItemRemovedEvent,
  AnnounceDroppedItemUpdatedEvent,
  AnnounceInventoryUpdatedEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useInventoryStore from "@/stores/useInventoryStore";
import useDroppedItemsStore from "@/stores/useDroppedItemsStore";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";

/**
 * Subscribes to the inventory-related server events: snapshots of the
 * local player's own inventory (server-authoritative — the store simply
 * mirrors them), and dropped item snapshots / removals for the world, which
 * the scene renders from. A pickup by the local player plays the pocket
 * rustle the hotbar swap uses, so collecting a drop is audible too.
 */
export default function useHandleInventoryEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onInventoryUpdated(event: AnnounceInventoryUpdatedEvent): void {
      if (cancel) return;
      // Only ever sent to its owner, but never trust the wire blindly
      if (event.uid !== uid) return;
      useInventoryStore.getState().setSlots(event.slots);
    }

    function onDroppedItemUpdated(event: AnnounceDroppedItemUpdatedEvent): void {
      if (cancel) return;
      useDroppedItemsStore.getState().setDroppedItem(event);
    }

    function onDroppedItemRemoved(event: AnnounceDroppedItemRemovedEvent): void {
      if (cancel) return;
      useDroppedItemsStore.getState().removeDroppedItem(event.dropped_item_id);
      if (event.reason === "picked_up" && event.picked_up_by_uid === uid) {
        playSoundEffect("equip_swap");
      }
    }

    connection.io.on("inventoryUpdated", onInventoryUpdated);
    connection.io.on("droppedItemUpdated", onDroppedItemUpdated);
    connection.io.on("droppedItemRemoved", onDroppedItemRemoved);

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("inventoryUpdated", onInventoryUpdated);
      connection.io.off("droppedItemUpdated", onDroppedItemUpdated);
      connection.io.off("droppedItemRemoved", onDroppedItemRemoved);
    };
  }, [connectionRef, uid]);
}
