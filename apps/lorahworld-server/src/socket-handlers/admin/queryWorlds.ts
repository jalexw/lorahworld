// queryWorlds.ts
//
// Admin command: list every stored world with its creation time and a
// snapshot of live state (loaded? how many players?), for the client's admin
// worlds page — a dungeon world with its dungeon record. Answered entirely
// through the acknowledgement, so one sent
// without it is ignored.

import { z } from "zod";
import type {
  QueryWorldsResponse,
  WorldOverview,
} from "@lorahworld/common/SocketEvents";
import type { WorldDefinition } from "@lorahworld/common/WorldDefinition";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";

const queryWorlds: TSocketEventHandler<"queryWorlds"> = createAdminCommandHandler({
  event: "queryWorlds",
  requireAck: true,
  // The query takes no arguments.
  readRequest: (): Record<string, never> => ({}),
  schema: z.object({}).strict(),
  invalidRequestReason: "Invalid queryWorlds request.",
  notAdminReason: "Only admins can list worlds.",
  failureReason: "Failed to list worlds.",
  run: async (_request, { context }): Promise<QueryWorldsResponse> => {
    const stored: readonly WorldDefinition[] = await context.listWorlds();
    const dungeons = (await context.listWorldDungeons?.()) ?? new Map();
    return {
      ok: true,
      worlds: stored.map((world): WorldOverview => {
        const handle = context.worlds.getWorld(world.id);
        const is_loaded: boolean = handle?.isActive ?? false;
        return {
          world,
          is_loaded,
          player_count: is_loaded ? handle!.playerCount : 0,
          dungeon: dungeons.get(world.id) ?? null,
        };
      }),
    };
  },
});

export default queryWorlds;
