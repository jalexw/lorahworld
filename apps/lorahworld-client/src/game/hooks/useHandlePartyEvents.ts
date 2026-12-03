"use client";

import { useEffect } from "react";
import { useGameServerConnectionRef } from "@/game/hooks/useGameServerConnectionRef";
import { describePartyNotice } from "@lorahworld/common/Parties";
import type {
  AnnouncePartyMessageEvent,
  AnnouncePartyNoticeEvent,
  AnnouncePartyUpdatedEvent,
} from "@lorahworld/common/SocketEvents";
import usePartyStore from "@/stores/usePartyStore";
import useChatStore from "@/stores/useChatStore";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { playSoundEffectNow } from "@/game/audio/GameAudioPlayer";

/**
 * Keeps `usePartyStore` current for as long as the connection lives — asks
 * the server where the local player stands once, then takes every
 * `partyUpdated` it sends — and writes the party's channel into the chat:
 * its members' messages (`partyMessage`) and what happens to it
 * (`partyNotice`, worded for the local player). An invitation, and a
 * message from another member, chime like a whisper. Mounted once per
 * connection by `GameServerPartyWatcher`, so the lobby hears it too; the
 * party is forgotten when the connection goes.
 */
function useHandlePartyEvents(): void {
  const connectionRef = useGameServerConnectionRef();
  const uid: string = useActiveUserUid();

  useEffect(() => {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }

    function onPartyUpdated(event: AnnouncePartyUpdatedEvent): void {
      if (event.type !== "partyUpdated") {
        throw new TypeError(
          "onPartyUpdated handler triggered without event 'type' set to 'partyUpdated'!",
        );
      }
      usePartyStore.getState().setParty(event);
    }

    function onPartyNotice(event: AnnouncePartyNoticeEvent): void {
      if (event.type !== "partyNotice") {
        throw new TypeError(
          "onPartyNotice handler triggered without event 'type' set to 'partyNotice'!",
        );
      }
      useChatStore.getState().addPartyNotice(describePartyNotice(event.notice, uid));
      if (event.notice.kind === "invite_received") {
        playSoundEffectNow("whisper_received");
      }
    }

    function onPartyMessage(event: AnnouncePartyMessageEvent): void {
      if (event.type !== "partyMessage") {
        throw new TypeError(
          "onPartyMessage handler triggered without event 'type' set to 'partyMessage'!",
        );
      }
      useChatStore.getState().addPartyMessage({
        uid: event.from.uid,
        character_name: event.from.character_name,
        text: event.message,
      });
      if (event.from.uid !== uid) {
        playSoundEffectNow("whisper_received");
      }
    }

    connection.io.on("partyUpdated", onPartyUpdated);
    connection.io.on("partyNotice", onPartyNotice);
    connection.io.on("partyMessage", onPartyMessage);
    connection.queryParty();
    return () => {
      connection.io.off("partyUpdated", onPartyUpdated);
      connection.io.off("partyNotice", onPartyNotice);
      connection.io.off("partyMessage", onPartyMessage);
      usePartyStore.getState().clearParty();
    };
  }, [uid]);
}

export { useHandlePartyEvents, useHandlePartyEvents as default };
