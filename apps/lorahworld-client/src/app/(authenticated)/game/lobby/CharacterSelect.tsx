"use client";

import { type FormEvent, useCallback, useEffect, useState, type ReactElement } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogIcon,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  cn,
  Input,
  Label,
  Spinner,
  useToast,
} from "@schemavaults/ui";
import { Check, Pencil, Trash2, UserPlus } from "lucide-react";
import Link from "next/link";
import type { Character } from "@/lib/Character";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useMyCharactersStore from "@/hooks/useMyCharactersStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import type {
  AnnounceCharacterActionRejectedEvent,
  AnnounceCharacterCreatedEvent,
  AnnounceCharacterDeletedEvent,
} from "@lorahworld/common/SocketEvents";

function DeleteCharacterButton({
  character,
}: {
  character: Character;
}): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();

  const onConfirmDelete = useCallback((): void => {
    if (!connectionRef.current) {
      toast({
        title: "Game server connection not ready!",
        variant: "destructive",
      });
      return;
    }
    connectionRef.current.deleteCharacter({
      type: "deleteCharacter",
      character_id: character.character_id,
    });
  }, [character.character_id, toast]);

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 text-destructive hover:text-destructive"
          aria-label={`Delete character '${character.name}'`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent tone="destructive">
        <AlertDialogHeader>
          <AlertDialogIcon />
          <AlertDialogTitle>
            Delete character &apos;{character.name}&apos;?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the character and its appearance. This
            action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirmDelete}>
            Delete Character
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CharacterListItem({
  character,
}: {
  character: Character;
}): ReactElement {
  const { character: selectedCharacter, selectCharacter } =
    useSelectedCharacterStore();
  const isSelected: boolean =
    selectedCharacter?.character_id === character.character_id;

  return (
    <li
      className={cn(
        "w-full",
        "flex flex-row items-center justify-between gap-2",
        "rounded-md border p-2",
        isSelected ? "border-primary bg-accent" : "border-border bg-card",
      )}
    >
      <button
        type="button"
        className={cn(
          "flex grow flex-row items-center gap-2 text-left",
          "hover:cursor-pointer",
        )}
        onClick={(): void => selectCharacter(character)}
      >
        {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
        <span className="font-medium">{character.name}</span>
      </button>
      {isSelected && (
        <Link href="/game/character-editor">
          <Button
            variant="outline"
            size="sm"
            className="flex flex-row items-center gap-2"
          >
            <Pencil className="h-4 w-4" />
            Edit Appearance
          </Button>
        </Link>
      )}
      <DeleteCharacterButton character={character} />
    </li>
  );
}

function CreateCharacterForm(): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { toast } = useToast();
  const [name, setName] = useState<string>("");
  const { selectCharacter } = useSelectedCharacterStore();
  const { appearance: draftAppearance } = useSavedCharacterAppearanceStore();

  // Auto-select a character this client just created; report refused creations.
  useEffect(() => {
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    let cancel: boolean = false;

    function onCharacterCreated(event: AnnounceCharacterCreatedEvent): void {
      if (cancel) return;
      selectCharacter(event.character);
      toast({
        title: `Created character '${event.character.name}'!`,
      });
    }

    function onCharacterActionRejected(
      event: AnnounceCharacterActionRejectedEvent,
    ): void {
      if (cancel) return;
      if (event.action !== "createCharacter") {
        return;
      }
      toast({
        title: "Failed to create character!",
        description: event.reason,
        variant: "destructive",
      });
    }

    connection.io.on("characterCreated", onCharacterCreated);
    connection.io.on("characterActionRejected", onCharacterActionRejected);

    return (): void => {
      cancel = true;
      connection.io.off("characterCreated", onCharacterCreated);
      connection.io.off("characterActionRejected", onCharacterActionRejected);
    };
  }, []);

  const onSubmit = useCallback(
    (e: FormEvent<HTMLFormElement>): void => {
      e.preventDefault();
      if (!connectionRef.current) {
        toast({
          title: "Game server connection not ready!",
          variant: "destructive",
        });
        return;
      }
      const trimmedName: string = name.trim();
      if (trimmedName.length === 0) {
        return;
      }
      connectionRef.current.createCharacter({
        type: "createCharacter",
        name: trimmedName,
        // New characters start from the appearance last saved in the character
        // editor (falling back to the default look).
        appearance: draftAppearance ?? DefaultCharacterAppearance,
      });
      setName("");
    },
    [name, draftAppearance, toast],
  );

  return (
    <form
      onSubmit={onSubmit}
      className={cn("flex flex-col gap-2", "rounded-md border border-border p-2")}
    >
      <Label htmlFor="new-character-name">Create a new character</Label>
      <div className="flex flex-row gap-2">
        <Input
          id="new-character-name"
          name="new-character-name"
          placeholder="<new character name>"
          value={name}
          onChange={(e): void => setName(e.target.value)}
        />
        <Button
          type="submit"
          className="flex shrink-0 flex-row items-center gap-2"
          disabled={name.trim().length < 3}
        >
          <UserPlus className="h-4 w-4" />
          Create
        </Button>
      </div>
    </form>
  );
}

/**
 * Lobby widget to pick which of the user's characters to play as (or create a
 * brand new one). Each character has a unique name and its own appearance.
 * Characters can also be deleted (behind a confirmation dialog).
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
        <p className="text-sm font-light">
          You don&apos;t have any characters yet. Create one to join the game!
        </p>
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
