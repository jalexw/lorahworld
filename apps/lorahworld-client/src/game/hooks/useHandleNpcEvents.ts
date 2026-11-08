"use client";

import { useEffect } from "react";
import type {
  AnnounceNpcDialogEvent,
  AnnounceNpcsInWorldEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import useNpcsStore from "@/stores/useNpcsStore";
import useNpcDialogStore from "@/stores/useNpcDialogStore";
import { releasePointerForDialog } from "@/game/controls/release-pointer-for-dialog";

/**
 * Keeps the NPC stores current: the world's NPCs from `npcsInWorld`, and
 * the conversation with one from `npcDialog` — a node opens (or moves on)
 * the dialog panel, freeing the mouse; null closes it. Events naming a
 * world other than the one this client joined (the tail of a world just
 * left) are ignored.
 */
export default function useHandleNpcEvents(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;
    const inJoinedWorld = (world: string): boolean => useJoinedWorldStore.getState().world === world;

    function onNpcsInWorld(event: AnnounceNpcsInWorldEvent): void {
      if (cancel || !inJoinedWorld(event.world)) return;
      useNpcsStore.getState().setNpcs(event.npcs);
    }

    function onNpcDialog(event: AnnounceNpcDialogEvent): void {
      if (cancel || !inJoinedWorld(event.world)) return;
      const dialog = useNpcDialogStore.getState();
      if (event.node_id === null) {
        // Only the talk that is showing (a stale end of an earlier one is not this one's)
        if (dialog.shown?.npc_id === event.npc_id) {
          dialog.closeDialog();
        }
        return;
      }
      releasePointerForDialog();
      dialog.showNode({ npc_id: event.npc_id, node_id: event.node_id, choices: event.choices });
    }

    connection.io.on("npcsInWorld", onNpcsInWorld);
    connection.io.on("npcDialog", onNpcDialog);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("npcsInWorld", onNpcsInWorld);
      connection.io.off("npcDialog", onNpcDialog);
    };
  }, [connectionRef]);
}
