// grantLoadout.ts
//
// Admin command (the chat's `/loadout`): max out every one of a player's skill
// trees and hand them one of each ability weapon, abilities bound. Target
// resolution and acknowledgement exactly like healPlayer; the response
// lists the trees maxed and where each weapon landed.

import { z } from "zod";
import {
  createGrantLoadoutRequestSchema,
  type GrantLoadoutResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const grantLoadout: TSocketEventHandler<"grantLoadout"> =
  createAdminCommandHandler({
    event: "grantLoadout",
    readRequest: readAdminPlayerCommandRequest,
    schema: createGrantLoadoutRequestSchema(z),
    invalidRequestReason:
      "Invalid grantLoadout request: expected an optional character name or uid.",
    notAdminReason: "Only admins can hand out the loadout.",
    failureReason: "Failed to hand out the loadout.",
    run: (request, { context, uid }): Promise<GrantLoadoutResponse> =>
      context.adminPlayerCommands.grantLoadout({
        socket_id: context.socket.id,
        admin_uid: uid,
        ...(request.target === undefined ? {} : { target: request.target }),
      }),
  });

export default grantLoadout;
