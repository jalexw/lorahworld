"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useState,
  type ReactElement,
} from "react";
import { Button, cn, Input, Label, useToast } from "@schemavaults/ui";
import { UserPlus } from "lucide-react";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import type {
  AnnounceCharacterActionRejectedEvent,
  AnnounceCharacterCreatedEvent,
} from "@lorahworld/common/SocketEvents";

/**
 * Creates a new character from a name. New characters start from the
 * appearance last saved in the character editor (falling back to the default
 * look); a character this client creates is selected as soon as the server
 * confirms it.
 */
export default function CreateCharacterForm(): ReactElement {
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
