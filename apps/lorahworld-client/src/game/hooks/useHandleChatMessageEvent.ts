"use client";

import { useEffect } from "react";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import type {
  AnnounceChatMessageEvent,
  AnnouncePrivateMessageEvent,
  AnnounceServerMessageEvent,
} from "@lorahworld/common/SocketEvents";
import useChatStore from "@/stores/useChatStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { whisperFromEvent, type IWhisperLine } from "@/game/chat/whispers";
import { playSoundEffectNow } from "@/game/audio/GameAudioPlayer";

/**
 * Appends chat messages sent by the server — players' messages, the
 * server's own (`serverMessage`, e.g. an admin's /announce) and whispers to
 * or from the local player (`privateMessage`) — to the chat store. Mounted
 * once per connection by the `/game` layout's `GameServerChatWatcher` (not by
 * `GameLogicProvider`), so the lobby's chat panel fills up before the player
 * joins a world and the in-game overlay continues the same history.
 */
function useHandleChatMessageEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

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

    function onPrivateMessage(event: AnnouncePrivateMessageEvent): void {
      if (cancel) return;

      if (event.type !== "privateMessage") {
        throw new TypeError(
          "onPrivateMessage handler triggered without event 'type' set to 'privateMessage'!",
        );
      }
      const whisper: IWhisperLine = whisperFromEvent(event, uid);
      useChatStore.getState().addWhisper(whisper);
      // A soft chime for a whisper someone sent us (now or never: no click
      // of ours caused it)
      if (whisper.direction === "incoming") {
        playSoundEffectNow("whisper_received");
      }
    }

    connection.io.on("chatMessage", onChatMessage);
    connection.io.on("serverMessage", onServerMessage);
    connection.io.on("privateMessage", onPrivateMessage);

    const unsubscribe = (): void => {
      cancel = true;
      connection.io.off("chatMessage", onChatMessage);
      connection.io.off("serverMessage", onServerMessage);
      connection.io.off("privateMessage", onPrivateMessage);
    };
    return unsubscribe;
  }, [uid]);
}

export { useHandleChatMessageEvent, useHandleChatMessageEvent as default };
