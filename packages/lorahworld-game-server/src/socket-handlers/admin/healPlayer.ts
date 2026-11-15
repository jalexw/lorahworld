// healPlayer.ts
//
// Admin command: restore a player's health to full. The target — the
// requester when omitted, otherwise a character name or uid — is resolved
// by the controller, which runs the heal in whatever world the player is in
// and answers with the game loop's real outcome.

import { z } from "zod";
import {
  createHealPlayerRequestSchema,
  type HealPlayerResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const healPlayer: TSocketEventHandler<"healPlayer"> = createAdminCommandHandler({
  event: "healPlayer",
  readRequest: readAdminPlayerCommandRequest,
  schema: createHealPlayerRequestSchema(z),
  invalidRequestReason:
    "Invalid healPlayer request: the target must be a character name or uid.",
  notAdminReason: "Only admins can heal players.",
  failureReason: "Failed to heal the player.",
  run: (request, { context, uid }): Promise<HealPlayerResponse> =>
    context.adminPlayerCommands.healPlayer({
      socket_id: context.socket.id,
      admin_uid: uid,
      ...(request.target === undefined ? {} : { target: request.target }),
    }),
});

export default healPlayer;
