"use client";

import { useCallback, type ReactElement } from "react";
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
  useToast,
} from "@schemavaults/ui";
import { Trash2 } from "lucide-react";
import type { Character } from "@/lib/Character";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";

/**
 * Deletes one of the player's characters, behind a confirmation dialog. The
 * outcome (deleted / refused) is reported by `CharacterSelect`, which listens
 * for the server's acknowledgement.
 */
export default function DeleteCharacterButton({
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
