"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@schemavaults/ui";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import type {
  AnnounceCharacterActionRejectedEvent,
  AnnounceCharacterCreatedEvent,
} from "@lorahworld/common/SocketEvents";
import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useSavedCharacterAppearanceStore from "@/hooks/useSavedCharacterAppearanceStore";
import useSelectedCharacterStore from "@/hooks/useSelectedCharacterStore";

export interface CreateFirstCharacter {
  /** Ask the server to create the character; resolves through the callbacks. */
  create: (name: string, appearance: PlayerAppearanceDefinition) => void;
  /** A creation request is in flight. */
  pending: boolean;
}

/**
 * The welcome flow's final step, on the wire: sends `createCharacter`, and on
 * the server's acknowledgement selects the new character (persisted, so the
 * play page knows who to join as), keeps its look as the editor's draft, and
 * goes straight into the game. A refusal (the name is taken) is handed back
 * to the flow so the player can pick another name.
 */
export default function useCreateFirstCharacter({
  onRejected,
}: {
  onRejected: (reason: string) => void;
}): CreateFirstCharacter {
  const connectionRef = useGameServerConnectionRef();
  const router = useRouter();
  const { toast } = useToast();
  const [pending, setPending] = useState<boolean>(false);
  const selectCharacter = useSelectedCharacterStore(
    (store) => store.selectCharacter,
  );
  const saveAppearanceToLocalStorage = useSavedCharacterAppearanceStore(
    (store) => store.saveAppearanceToLocalStorage,
  );

  const onCharacterCreated = useEffectEvent(
    (event: AnnounceCharacterCreatedEvent): void => {
      setPending(false);
      selectCharacter(event.character);
      saveAppearanceToLocalStorage(event.character.appearance);
      toast({
        title: `Welcome, ${event.character.name}!`,
        description: "Entering the world...",
      });
      router.push("/game/play");
    },
  );

  const onCharacterActionRejected = useEffectEvent(
    (event: AnnounceCharacterActionRejectedEvent): void => {
      if (event.action !== "createCharacter") {
        return;
      }
      setPending(false);
      onRejected(event.reason);
    },
  );

  useEffect(() => {
    const connection = connectionRef.current;
    if (!connection) {
      return;
    }
    connection.io.on("characterCreated", onCharacterCreated);
    connection.io.on("characterActionRejected", onCharacterActionRejected);
    return (): void => {
      connection.io.off("characterCreated", onCharacterCreated);
      connection.io.off("characterActionRejected", onCharacterActionRejected);
    };
  }, []);

  const create = useCallback(
    (name: string, appearance: PlayerAppearanceDefinition): void => {
      const connection = connectionRef.current;
      if (!connection) {
        toast({
          title: "Game server connection not ready!",
          variant: "destructive",
        });
        return;
      }
      setPending(true);
      connection.createCharacter({ type: "createCharacter", name, appearance });
    },
    [connectionRef, toast],
  );

  return { create, pending };
}
