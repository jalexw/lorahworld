// updateCharacterAppearance.ts
//
// Save a new appearance for one of the authenticated player's characters
// (the character editor). Someone else's character reads as missing.

import { z } from "zod";
import { createUpdateCharacterAppearanceRequestSchema } from "@lorahworld/common/SocketEvents";
import type { Character } from "@lorahworld/common/player";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { rejectCharacterAction } from "./reject-character-action";

const updateCharacterAppearanceRequestSchema =
  createUpdateCharacterAppearanceRequestSchema(z);

const updateCharacterAppearance: TSocketEventHandler<"updateCharacterAppearance"> =
  ({ socket, characters }) =>
  (request: unknown): void => {
    const uid: string | undefined = requireAuthenticatedUid(
      socket,
      "updateCharacterAppearance",
    );
    if (!uid) {
      return;
    }
    const parsed = updateCharacterAppearanceRequestSchema.safeParse(request);
    if (!parsed.success) {
      error(
        `Received invalid updateCharacterAppearance request from socket '${socket.id}'`,
      );
      rejectCharacterAction(
        socket,
        "updateCharacterAppearance",
        "Invalid appearance update request.",
      );
      return;
    }
    characters
      .updateAppearance({
        character_id: parsed.data.character_id,
        owner_uid: uid,
        appearance: parsed.data.appearance,
      })
      .then((character: Character | null): void => {
        if (!character) {
          rejectCharacterAction(
            socket,
            "updateCharacterAppearance",
            "Character does not exist or does not belong to the authenticated user.",
          );
          return;
        }
        socket.emit("characterUpdated", {
          type: "characterUpdated",
          character,
        });
      })
      .catch((e: unknown): void => {
        error(`Error handling updateCharacterAppearance: ${describeError(e)}`);
        rejectCharacterAction(
          socket,
          "updateCharacterAppearance",
          "Failed to update character appearance.",
        );
      });
  };

export default updateCharacterAppearance;
