// setBuilding.ts
//
// Admin command: switch whether players may change a world's blocks (or
// every world's but the dungeons' when none is named). Persisted like
// setMobSpawning and pushed into running workers, where it decides the next
// place, break, till or sow.

import { z } from "zod";
import {
  createSetBuildingRequestSchema,
  type SetBuildingResponse,
} from "@lorahworld/common/SocketEvents";
import {
  BUILDING_SETTINGS,
  isValidBuildingSetting,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setBuilding: TSocketEventHandler<"setBuilding"> = createAdminCommandHandler({
  event: "setBuilding",
  readRequest: readWorldSettingRequest("building"),
  schema: createSetBuildingRequestSchema(z),
  invalidRequestReason: ([building]: readonly unknown[]): string =>
    typeof building === "string" && !isValidBuildingSetting(building)
      ? `Unknown building setting '${building}': expected one of ${BUILDING_SETTINGS.join(", ")}.`
      : "Invalid setBuilding request.",
  notAdminReason: "Only admins can switch building.",
  failureReason: "Failed to switch building.",
  run: async (request, { context, uid }): Promise<SetBuildingResponse> => {
    const result = await context.worldBuilding.setWorldBuilding({
      building: request.building,
      world: request.world ?? null,
      admin_uid: uid,
    });
    if (result.updated.length === 0) {
      return {
        ok: false,
        reason: request.world
          ? `Unknown world '${request.world}'.`
          : "There are no worlds to switch building in.",
      };
    }
    return {
      ok: true,
      building: request.building,
      worlds: result.updated.map((world): WorldId => world.id),
      live_worlds: [...result.live],
    };
  },
});

export default setBuilding;
