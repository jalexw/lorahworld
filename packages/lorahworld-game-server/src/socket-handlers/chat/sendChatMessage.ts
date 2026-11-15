// sendChatMessage.ts
//
// Relay a chat message to everyone on the server, attributed to the
// sender's character — so a socket that has not joined a world (still in
// the lobby) cannot chat. Chat commands never reach here: the client runs
// them itself (see the client's game/chat/chat-commands/).

import { z } from "zod";
import { createSendChatMessageRequestSchema } from "@lorahworld/common/SocketEvents";
import { error, log } from "@/utils/logger";
import { requireAuthenticatedUid } from "../authenticated-uid";
import type { TSocketEventHandler } from "../SocketEventHandler";

const sendChatMessageRequestSchema = createSendChatMessageRequestSchema(z);

const sendChatMessage: TSocketEventHandler<"sendChatMessage"> =
  ({ socket, server, worlds }) =>
  (request: unknown): void => {
    const uid: string | undefined = requireAuthenticatedUid(
      socket,
      "sendChatMessage",
    );
    if (!uid) {
      return;
    }
    const parsed = sendChatMessageRequestSchema.safeParse(request);
    if (!parsed.success) {
      error(
        `Received invalid sendChatMessage request from socket '${socket.id}'`,
      );
      return;
    }
    const character = worlds.getSocketCharacter(socket.id);
    if (!character) {
      error(
        `Ignoring sendChatMessage from socket '${socket.id}': player '${uid}' has not joined a world.`,
      );
      return;
    }
    log(`[chat] <${character.character_name}> ${parsed.data.message}`);
    server.emit("chatMessage", {
      type: "chatMessage",
      server_timestamp: Date.now(),
      uid,
      character_id: character.character_id,
      character_name: character.character_name,
      message: parsed.data.message,
    });
  };

export default sendChatMessage;
