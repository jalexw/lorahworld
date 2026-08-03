"use client";

import { useGameServerConnectionRef } from "@/hooks/useGameServerConnectionRef";
import useMyCharactersStore from "@/hooks/useMyCharactersStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import type {
  AnnounceCharacterCreatedEvent,
  AnnounceCharacterDeletedEvent,
  AnnounceCharacterUpdatedEvent,
  AnnounceMyCharactersEvent,
} from "@lorahworld/common/SocketEvents";
import { useEffect } from "react";

/**
 * Keeps the local "my characters" store in sync with the game server: queries
 * the character list once the connection is up and folds in character
 * created/updated acknowledgements. Also refreshes the persisted lobby
 * selection when the selected character changes server-side.
 */
export default function useWatchMyCharacters(): void {
  const connectionRef = useGameServerConnectionRef();
  const { setCharacters, upsertCharacter, removeCharacter } =
    useMyCharactersStore();
  const { syncCharacter, forgetCharacter } = useSelectedCharacterStore();

  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;

    let cancel: boolean = false;

    function onMyCharacters(event: AnnounceMyCharactersEvent): void {
      if (cancel) return;
      setCharacters(event.characters);
      for (const character of event.characters) {
        syncCharacter(character);
      }
    }

    function onCharacterCreated(event: AnnounceCharacterCreatedEvent): void {
      if (cancel) return;
      upsertCharacter(event.character);
    }

    function onCharacterUpdated(event: AnnounceCharacterUpdatedEvent): void {
      if (cancel) return;
      upsertCharacter(event.character);
      syncCharacter(event.character);
    }

    function onCharacterDeleted(event: AnnounceCharacterDeletedEvent): void {
      if (cancel) return;
      removeCharacter(event.character.character_id);
      forgetCharacter(event.character.character_id);
    }

    connection.io.on("myCharacters", onMyCharacters);
    connection.io.on("characterCreated", onCharacterCreated);
    connection.io.on("characterUpdated", onCharacterUpdated);
    connection.io.on("characterDeleted", onCharacterDeleted);

    connection.queryMyCharacters();

    return function unsubscribe(): void {
      cancel = true;
      connection.io.off("myCharacters", onMyCharacters);
      connection.io.off("characterCreated", onCharacterCreated);
      connection.io.off("characterUpdated", onCharacterUpdated);
      connection.io.off("characterDeleted", onCharacterDeleted);
      return;
    };
  }, []);
}
