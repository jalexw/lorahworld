// openDungeonPortal.ts
//
// Admin command (the chat's `/rift`): tear a rift to a dungeon open right
// beside a player — the named dungeon, or one rolled like any rift's. The
// target — the requester when omitted, otherwise a character name or uid —
// is resolved by the controller, which opens the rift in whatever world the
// player is in and answers with the game loop's real outcome.

import { z } from "zod";
import {
  createOpenDungeonPortalRequestSchema,
  type OpenDungeonPortalResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const openDungeonPortal: TSocketEventHandler<"openDungeonPortal"> = createAdminCommandHandler({
  event: "openDungeonPortal",
  readRequest: readAdminPlayerCommandRequest,
  schema: createOpenDungeonPortalRequestSchema(z),
  invalidRequestReason:
    "Invalid openDungeonPortal request: name a dungeon that exists, and a target by character name or uid.",
  notAdminReason: "Only admins can open rifts to dungeons.",
  failureReason: "Failed to open a rift.",
  run: (request, { context, uid }): Promise<OpenDungeonPortalResponse> =>
    context.adminPlayerCommands.openDungeonPortal({
      socket_id: context.socket.id,
      admin_uid: uid,
      ...(request.target === undefined ? {} : { target: request.target }),
      ...(request.dungeon_type_id === undefined
        ? {}
        : { dungeon_type_id: request.dungeon_type_id }),
    }),
});

export default openDungeonPortal;
