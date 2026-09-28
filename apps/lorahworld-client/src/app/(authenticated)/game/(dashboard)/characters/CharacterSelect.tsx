"use client";

import { useEffect, type ReactElement } from "react";
import { cn, Spinner, useToast } from "@schemavaults/ui";
import type { Character } from "@/lib/Character";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useMyCharactersStore from "@/hooks/useMyCharactersStore";
import type {
  AnnounceCharacterActionRejectedEvent,
  AnnounceCharacterDeletedEvent,
} from "@lorahworld/common/SocketEvents";
import CharacterListItem from "./CharacterListItem";
import CreateCharacterForm from "./CreateCharacterForm";
import NoCharactersYet from "./NoCharactersYet";

/**
 * The characters page's widget: pick which of the user's characters to play
 * as (or create a brand new one). Each character has a unique name and its own
 * appearance. Characters can also be deleted (behind a confirmation dialog).
 */
export default function CharacterSelect(): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();
  const { characters } = useMyCharactersStore();

  // Report the outcome of deletions requested from this page. (The character
  // stores themselves are kept in sync by useWatchMyCharacters.)
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onCharacterDeleted(event: AnnounceCharacterDeletedEvent): void {
      if (cancel) return;
      toast({
        title: `Deleted character '${event.character.name}'.`,
      });
    }

    function onCharacterActionRejected(
      event: AnnounceCharacterActionRejectedEvent,
    ): void {
      if (cancel) return;
      if (event.action !== "deleteCharacter") {
        return;
      }
      toast({
        title: "Failed to delete character!",
        description: event.reason,
        variant: "destructive",
      });
    }

    connection.io.on("characterDeleted", onCharacterDeleted);
    connection.io.on("characterActionRejected", onCharacterActionRejected);

    return (): void => {
      cancel = true;
      connection.io.off("characterDeleted", onCharacterDeleted);
      connection.io.off("characterActionRejected", onCharacterActionRejected);
    };
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-medium">Your characters</h3>
      {characters === null ? (
        <div className="flex items-center justify-center p-4">
          <Spinner />
        </div>
      ) : characters.length === 0 ? (
        <NoCharactersYet />
      ) : (
        <ul
          className={cn(
            "flex flex-col flex-nowrap",
            "justify-start items-stretch",
            "gap-2",
          )}
        >
          {characters.map(
            (character: Character): ReactElement => (
              <CharacterListItem
                key={character.character_id}
                character={character}
              />
            ),
          )}
        </ul>
      )}
      <CreateCharacterForm />
    </div>
  );
}
