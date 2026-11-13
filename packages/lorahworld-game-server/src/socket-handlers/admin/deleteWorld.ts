// deleteWorld.ts
//
// Admin command: permanently delete a world (terrain and blocks cascade),
// kicking any players in it back to the lobby first. The server's default
// world is re-created from scratch afterwards — with the currently
// configured default terrain generator — so joins always have a world to
// land in. Answered entirely through the acknowledgement; a deleteWorld
// without one is ignored rather than deleting anything silently.

import { z } from "zod";
import {
  createDeleteWorldRequestSchema,
  type DeleteWorldResponse,
} from "@lorahworld/common/SocketEvents";
import type { IWorldDeletionResult } from "@/admin/WorldDeletionController";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const deleteWorld: TSocketEventHandler<"deleteWorld"> = createAdminCommandHandler({
  event: "deleteWorld",
  requireAck: true,
  readRequest: ([world]: readonly unknown[]): { world: unknown } => ({ world }),
  schema: createDeleteWorldRequestSchema(z),
  invalidRequestReason: "Invalid deleteWorld request: expected a world id.",
  notAdminReason: "Only admins can delete worlds.",
  failureReason: "Failed to delete the world.",
  run: async (request, { context, uid }): Promise<DeleteWorldResponse> => {
    const result: IWorldDeletionResult | null =
      await context.worldDeletion.deleteWorld({
        world: request.world,
        admin_uid: uid,
      });
    if (!result) {
      return { ok: false, reason: `Unknown world '${request.world}'.` };
    }
    return {
      ok: true,
      world: result.deleted.id,
      kicked_players: result.kicked_players,
      world_regenerated: result.regenerated !== null,
    };
  },
});

export default deleteWorld;
