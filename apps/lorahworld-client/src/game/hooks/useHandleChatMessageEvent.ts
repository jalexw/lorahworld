"use client";

import { useEffect } from "react";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import type {
  AnnounceChatMessageEvent,
  AnnounceServerMessageEvent,
} from "@lorahworld/common/SocketEvents";
import useChatStore from "@/stores/useChatStore";

/**
 * Appends chat messages broadcast by the server — players' messages and the
 * server's own (`serverMessage`, e.g. an admin's /announce) — to the chat
 * store. Mounted
 * once per connection by the `/game` layout's `GameServerChatWatcher` (not by
 * `GameLogicProvider`), so the lobby's chat panel fills up before the player
 * joins a world and the in-game overlay continues the same history.
 */
function useHandleChatMessageEvent(): void {
  const connectionRef = useGameServerConnectionRef();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onChatMessage(event: AnnounceChatMessageEvent): void {
      if (cancel) return;

      if (event.type !== "chatMessage") {
        throw new TypeError(
          "onChatMessage handler triggered without event 'type' set to 'chatMessage'!",
        );
      }
      useChatStore.getState().addPlayerMessage({
        uid: event.uid,
        character_id: event.character_id,
        character_name: event.character_name,
        text: event.message,
      });
    }

    function onServerMessage(event: AnnounceServerMessageEvent): void {
      if (cancel) return;

      if (event.type !== "serverMessage") {
        throw new TypeError(
          "onServerMessage handler triggered without event 'type' set to 'serverMessage'!",
        );
      }
      useChatStore.getState().addServerMessage(event.message);
    }

    connection.io.on("chatMessage", onChatMessage);
    connection.io.on("serverMessage", onServerMessage);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("chatMessage", onChatMessage);
      connection.io.off("serverMessage", onServerMessage);
    };
    return unsubscribe;
  }, []);
}

export { useHandleChatMessageEvent, useHandleChatMessageEvent as default };
