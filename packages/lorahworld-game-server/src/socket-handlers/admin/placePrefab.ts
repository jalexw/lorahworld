// placePrefab.ts
//
// The map editor's prefab tool: set a pre-made structure down whole where
// the requester aims (see @/Prefabs). Admins only, and always on the
// requester — the world's game loop checks they are in a game mode that
// edits the map, and answers with how much it built or why it built
// nothing.

import { z } from "zod";
import {
  createPlacePrefabRequestSchema,
  type PlacePrefabResponse,
} from "@lorahworld/common/SocketEvents";
import { normalizePrefabRotation } from "@lorahworld/common/Prefabs";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const placePrefab: TSocketEventHandler<"placePrefab"> = createAdminCommandHandler({
  event: "placePrefab",
  readRequest: ([request]) => request,
  schema: createPlacePrefabRequestSchema(z),
  invalidRequestReason:
    "Invalid placePrefab request: expected a prefab, the cell to set it down in, a rotation of 0-3 quarter turns and a seed.",
  notAdminReason: "Only admins can use the map editor.",
  failureReason: "Failed to set the prefab down.",
  run: (request, { context, uid }): Promise<PlacePrefabResponse> =>
    context.adminPlayerCommands.placePrefab({
      socket_id: context.socket.id,
      admin_uid: uid,
      prefab_id: request.prefab_id,
      anchor: request.anchor,
      rotation: normalizePrefabRotation(request.rotation),
      seed: request.seed,
    }),
});

export default placePrefab;
