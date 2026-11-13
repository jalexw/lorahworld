// setTime.ts
//
// Admin command: set the time of day in one world, or in every world when
// no world is named. Persisted as an override on each world's row, so the
// clock keeps running from the new time and unloaded worlds pick it up.

import { z } from "zod";
import {
  createSetTimeRequestSchema,
  type SetTimeResponse,
} from "@lorahworld/common/SocketEvents";
import type { WorldDefinition, WorldId } from "@lorahworld/common/WorldDefinition";
import { normalizeDaylightCyclePhase } from "@lorahworld/common/WorldTime";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setTime: TSocketEventHandler<"setTime"> = createAdminCommandHandler({
  event: "setTime",
  readRequest: readWorldSettingRequest("daylight_cycle"),
  schema: createSetTimeRequestSchema(z),
  invalidRequestReason:
    "Invalid setTime request: the daylight cycle must be a number between 0 and 1.",
  notAdminReason: "Only admins can set the time.",
  failureReason: "Failed to set the time.",
  run: async (request, { context, uid }): Promise<SetTimeResponse> => {
    const updated: readonly WorldDefinition[] =
      await context.worldTime.setWorldTime({
        daylight_cycle: request.daylight_cycle,
        world: request.world ?? null,
        admin_uid: uid,
      });
    if (updated.length === 0) {
      return {
        ok: false,
        reason: request.world
          ? `Unknown world '${request.world}'.`
          : "There are no worlds to set the time in.",
      };
    }
    return {
      ok: true,
      // The phase actually stored, so an accepted 1 is reported as the 0
      // (sunrise) it wraps around to.
      daylight_cycle: normalizeDaylightCyclePhase(request.daylight_cycle),
      worlds: updated.map((world): WorldId => world.id),
    };
  },
});

export default setTime;
