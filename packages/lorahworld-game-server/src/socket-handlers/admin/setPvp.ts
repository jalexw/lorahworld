// setPvp.ts
//
// Admin command: switch whether players may hurt each other in a world (or
// every world when none is named). Persisted like setInventoryOnDeath and
// pushed into running workers, where it decides the next blow.

import { z } from "zod";
import {
  createSetPvpRequestSchema,
  type SetPvpResponse,
} from "@lorahworld/common/SocketEvents";
import {
  isValidPvpSetting,
  PVP_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setPvp: TSocketEventHandler<"setPvp"> = createAdminCommandHandler({
  event: "setPvp",
  readRequest: readWorldSettingRequest("pvp"),
  schema: createSetPvpRequestSchema(z),
  invalidRequestReason: ([pvp]: readonly unknown[]): string =>
    typeof pvp === "string" && !isValidPvpSetting(pvp)
      ? `Unknown PvP setting '${pvp}': expected one of ${PVP_SETTINGS.join(", ")}.`
      : "Invalid setPvp request.",
  notAdminReason: "Only admins can set whether players may hurt each other.",
  failureReason: "Failed to set whether players may hurt each other.",
  run: async (request, { context, uid }): Promise<SetPvpResponse> => {
    const result = await context.worldPvp.setWorldPvp({
      pvp: request.pvp,
      world: request.world ?? null,
      admin_uid: uid,
    });
    if (result.updated.length === 0) {
      return {
        ok: false,
        reason: request.world
          ? `Unknown world '${request.world}'.`
          : "There are no worlds to set PvP in.",
      };
    }
    return {
      ok: true,
      pvp: request.pvp,
      worlds: result.updated.map((world): WorldId => world.id),
      live_worlds: [...result.live],
    };
  },
});

export default setPvp;
