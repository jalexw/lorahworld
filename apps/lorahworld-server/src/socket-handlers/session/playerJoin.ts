// playerJoin.ts
//
// Join a world with one of the player's characters. The auth middleware
// bound the authenticated uid to socket.data.uid; a join claiming any other
// identity is refused.

import { z } from "zod";
import { createJoinGameRequestSchema } from "@lorahworld/common/JoinGameRequest";
import { error, log } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { TSocketEventHandler } from "../SocketEventHandler";

const joinGameRequestSchema = createJoinGameRequestSchema(z);

const playerJoin: TSocketEventHandler<"playerJoin"> =
  ({ socket, worlds }) =>
  (request: unknown): void => {
    const parsed = joinGameRequestSchema.safeParse(request);
    if (!parsed.success) {
      error(`Received invalid request to join game from socket '${socket.id}'`);
      return;
    }
    const uid: string = parsed.data.uid;

    const authenticatedUid: string | undefined = socket.data.uid;
    if (!authenticatedUid || authenticatedUid !== uid) {
      error(
        `Rejecting playerJoin from socket '${socket.id}': requested uid '${uid}' does not match authenticated uid '${authenticatedUid ?? "<none>"}'.`,
      );
      socket.emit("joinRejected", {
        reason: "Requested uid does not match the authenticated user.",
      });
      return;
    }

    log(
      `Player '${uid}' is attempting to join the game with character '${parsed.data.character_id}'! (socket ID: ${socket.id})`,
    );
    worlds.join(socket, parsed.data).catch((e: unknown): void => {
      error(`Error handling playerJoin: ${describeError(e)}`);
    });
  };

export default playerJoin;
