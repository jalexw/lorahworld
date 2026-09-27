// deleteCharacter.ts
//
// Delete one of the authenticated player's characters — refused while that
// character is playing in a world, from this socket or any other.

import { z } from "zod";
import { createDeleteCharacterRequestSchema } from "@lorahworld/common/SocketEvents";
import type { Character } from "@lorahworld/common/player";
import { error, log } from "@/utils/logger";
import describeError from "@/utils/describeError";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { rejectCharacterAction } from "./reject-character-action";

const deleteCharacterRequestSchema = createDeleteCharacterRequestSchema(z);

const deleteCharacter: TSocketEventHandler<"deleteCharacter"> =
  ({ socket, server, worlds, characters }) =>
  (request: unknown): void => {
    const uid: string | undefined = requireAuthenticatedUid(
      socket,
      "deleteCharacter",
    );
    if (!uid) {
      return;
    }
    const parsed = deleteCharacterRequestSchema.safeParse(request);
    if (!parsed.success) {
      error(
        `Received invalid deleteCharacter request from socket '${socket.id}'`,
      );
      rejectCharacterAction(
        socket,
        "deleteCharacter",
        "Invalid character deletion request.",
      );
      return;
    }
    const character_id: string = parsed.data.character_id;

    for (const connected of server.of("/").sockets.values()) {
      if (worlds.getSocketCharacter(connected.id)?.character_id === character_id) {
        rejectCharacterAction(
          socket,
          "deleteCharacter",
          "Character is currently in game. Leave the game first.",
        );
        return;
      }
    }

    characters
      .delete({ character_id, owner_uid: uid })
      .then((character: Character | null): void => {
        if (!character) {
          rejectCharacterAction(
            socket,
            "deleteCharacter",
            "Character does not exist or does not belong to the authenticated user.",
          );
          return;
        }
        log(
          `Player '${uid}' deleted character '${character.name}' ('${character.character_id}').`,
        );
        socket.emit("characterDeleted", {
          type: "characterDeleted",
          character,
        });
      })
      .catch((e: unknown): void => {
        error(`Error handling deleteCharacter: ${describeError(e)}`);
        rejectCharacterAction(
          socket,
          "deleteCharacter",
          "Failed to delete character.",
        );
      });
  };

export default deleteCharacter;
