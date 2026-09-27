// sendServerAnnouncement.ts
//
// Admin command (the chat's `/announce`): send a message to every connected
// player — in a world or still in the lobby — as a `serverMessage`, which
// clients show as coming from the server rather than from the admin's
// character. The server log records which admin sent it.

import { z } from "zod";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  createSendServerAnnouncementRequestSchema,
  type SendServerAnnouncementResponse,
} from "@lorahworld/common/SocketEvents";
import { log } from "@/utils/logger";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { countConnectedPlayers } from "../server-info/countConnectedPlayers";

const sendServerAnnouncement: TSocketEventHandler<"sendServerAnnouncement"> =
  createAdminCommandHandler({
    event: "sendServerAnnouncement",
    readRequest: ([request]: readonly unknown[]): unknown => request,
    schema: createSendServerAnnouncementRequestSchema(z),
    invalidRequestReason: `Invalid announcement: the message must be between 1 and ${CHAT_MESSAGE_MAX_LENGTH} characters.`,
    notAdminReason: "Only admins can make announcements.",
    failureReason: "Failed to send the announcement.",
    run: (request, { context, uid }): SendServerAnnouncementResponse => {
      log(`[chat] [SERVER] ${request.message} (announced by '${uid}')`);
      context.server.emit("serverMessage", {
        type: "serverMessage",
        server_timestamp: Date.now(),
        message: request.message,
      });
      return { ok: true, recipients: countConnectedPlayers(context.server) };
    },
  });

export default sendServerAnnouncement;
