// createCharacter.ts
//
// Create a character owned by the authenticated player. A taken name (or
// any other failure) is answered with characterActionRejected.

import { z } from "zod";
import { createCreateCharacterRequestSchema } from "@lorahworld/common/SocketEvents";
import {
  DefaultCharacterAppearance,
  type Character,
} from "@lorahworld/common/player";
import { error, log } from "@/utils/logger";
import describeError from "@/utils/describeError";
import { CharacterNameTakenError } from "@/db/queries/characters/createCharacter";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { rejectCharacterAction } from "./reject-character-action";

const createCharacterRequestSchema = createCreateCharacterRequestSchema(z);

const createCharacter: TSocketEventHandler<"createCharacter"> =
  ({ socket, characters }) =>
  (request: unknown): void => {
    const uid: string | undefined = requireAuthenticatedUid(
      socket,
      "createCharacter",
    );
    if (!uid) {
      return;
    }
    const parsed = createCharacterRequestSchema.safeParse(request);
    if (!parsed.success) {
      error(
        `Received invalid createCharacter request from socket '${socket.id}'`,
      );
      rejectCharacterAction(
        socket,
        "createCharacter",
        "Invalid character creation request.",
      );
      return;
    }
    characters
      .create({
        owner_uid: uid,
        name: parsed.data.name,
        appearance: parsed.data.appearance ?? DefaultCharacterAppearance,
      })
      .then((character: Character): void => {
        log(
          `Player '${uid}' created character '${character.name}' ('${character.character_id}').`,
        );
        socket.emit("characterCreated", {
          type: "characterCreated",
          character,
        });
      })
      .catch((e: unknown): void => {
        if (e instanceof CharacterNameTakenError) {
          rejectCharacterAction(
            socket,
            "createCharacter",
            `Character name '${parsed.data.name}' is already taken!`,
          );
          return;
        }
        error(`Error handling createCharacter: ${describeError(e)}`);
        rejectCharacterAction(
          socket,
          "createCharacter",
          "Failed to create character.",
        );
      });
  };

export default createCharacter;
