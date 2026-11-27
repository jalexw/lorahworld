"use client";

// useHandlePlayerEmotedEvent.ts
//
// Plays every `playerEmoted` — the local player's own included, which only
// ever start from the server's announcement — on the performer's rig, turned
// the way they faced (the emote store, read by the animation and rotation
// controllers each frame), and words it in the chat of everyone within
// sight ("Wren waves."). An emote from another world (in flight across a
// swap) is ignored.

import { useEffect } from "react";
import { getEmoteDefinition } from "@lorahworld/common/Emotes";
import type { AnnouncePlayerEmotedEvent } from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import usePlayerEmotesStore from "@/stores/usePlayerEmotesStore";
import useChatStore from "@/stores/useChatStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import { usePlayerCharacterNamesStore } from "@/stores/usePlayerCharacterNamesStore";
import useServerPlayerListStore from "@/stores/useServerPlayerListStore";
import { isEmoteWithinChatRange } from "@/game/emotes/emote-chat";

/** What the performer is called: their character in this world, else the server's list. */
function performerName(uid: string): string | null {
  return (
    usePlayerCharacterNamesStore.getState().character_names[uid] ??
    useServerPlayerListStore.getState().players?.find((player) => player.uid === uid)
      ?.character_name ??
    null
  );
}

export default function useHandlePlayerEmotedEvent(): void {
  const connectionRef = useGameServerConnectionRef();
  const localUid: string = useActiveUserUid();

  useEffect(() => {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }
    let cancel: boolean = false;

    function onPlayerEmoted(event: AnnouncePlayerEmotedEvent): void {
      if (cancel) return;
      const joined = useJoinedWorldStore.getState().world;
      if (joined !== null && event.world !== joined) {
        return;
      }
      usePlayerEmotesStore
        .getState()
        .startEmote(event.uid, event.emote_id, event.facing_yaw);

      const positions = usePlayerMovementsStore.getState().player_positions;
      const name: string | null = performerName(event.uid);
      if (
        name !== null &&
        isEmoteWithinChatRange(
          event.uid,
          localUid,
          positions[event.uid]?.position ?? null,
          positions[localUid]?.position ?? null,
        )
      ) {
        useChatStore.getState().addEmoteLine({
          uid: event.uid,
          character_name: name,
          text: getEmoteDefinition(event.emote_id).chat_action,
        });
      }
    }

    connection.io.on("playerEmoted", onPlayerEmoted);
    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("playerEmoted", onPlayerEmoted);
    };
  }, [connectionRef, localUid]);
}
