// editTerrain.ts
//
// The map editor's terrain brush: one stroke raising, lowering, flattening
// or smoothing the ground round where the requester aims (see
// @/MapEditor). Admins only, and always on the requester — the world's
// game loop checks they are in a game mode that edits the map, and answers
// with how much ground moved or why none did.

import { z } from "zod";
import {
  createEditTerrainRequestSchema,
  type EditTerrainResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const editTerrain: TSocketEventHandler<"editTerrain"> = createAdminCommandHandler({
  event: "editTerrain",
  readRequest: ([request]) => request,
  schema: createEditTerrainRequestSchema(z),
  invalidRequestReason:
    "Invalid editTerrain request: expected a brush tool, the point to stroke round, a radius and (to flatten) an optional level.",
  notAdminReason: "Only admins can use the map editor.",
  failureReason: "Failed to reshape the terrain.",
  run: (request, { context, uid }): Promise<EditTerrainResponse> =>
    context.adminPlayerCommands.editTerrain({
      socket_id: context.socket.id,
      admin_uid: uid,
      tool: request.tool,
      center: [request.center[0], request.center[1]],
      radius: request.radius,
      ...(request.level === undefined ? {} : { level: request.level }),
    }),
});

export default editTerrain;
