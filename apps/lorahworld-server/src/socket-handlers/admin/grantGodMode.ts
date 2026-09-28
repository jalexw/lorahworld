// grantGodMode.ts
//
// Admin command (the chat's `/god`): max out every one of a player's skill
// trees and hand them one of each ability weapon, abilities bound. Target
// resolution and acknowledgement exactly like healPlayer; the response
// lists the trees maxed and where each weapon landed.

import { z } from "zod";
import {
  createGrantGodModeRequestSchema,
  type GrantGodModeResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const grantGodMode: TSocketEventHandler<"grantGodMode"> =
  createAdminCommandHandler({
    event: "grantGodMode",
    readRequest: readAdminPlayerCommandRequest,
    schema: createGrantGodModeRequestSchema(z),
    invalidRequestReason:
      "Invalid grantGodMode request: expected an optional character name or uid.",
    notAdminReason: "Only admins can grant god mode.",
    failureReason: "Failed to grant god mode.",
    run: (request, { context, uid }): Promise<GrantGodModeResponse> =>
      context.adminPlayerCommands.grantGodMode({
        socket_id: context.socket.id,
        admin_uid: uid,
        ...(request.target === undefined ? {} : { target: request.target }),
      }),
  });

export default grantGodMode;
