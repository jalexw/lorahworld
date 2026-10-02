// setDungeonPortals.ts
//
// Admin command: switch whether rifts to dungeons open in a world (or in
// every world but the dungeons when none is named). Persisted like
// setInventoryOnDeath and pushed into running workers; disabling closes the
// rifts standing open there.

import { z } from "zod";
import {
  createSetDungeonPortalsRequestSchema,
  type SetDungeonPortalsResponse,
} from "@lorahworld/common/SocketEvents";
import {
  isValidDungeonPortalsSetting,
  DUNGEON_PORTALS_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setDungeonPortals: TSocketEventHandler<"setDungeonPortals"> =
  createAdminCommandHandler({
    event: "setDungeonPortals",
    readRequest: readWorldSettingRequest("dungeon_portals"),
    schema: createSetDungeonPortalsRequestSchema(z),
    invalidRequestReason: ([dungeon_portals]: readonly unknown[]): string =>
      typeof dungeon_portals === "string" &&
      !isValidDungeonPortalsSetting(dungeon_portals)
        ? `Unknown dungeon portal setting '${dungeon_portals}': expected one of ${DUNGEON_PORTALS_SETTINGS.join(", ")}.`
        : "Invalid setDungeonPortals request.",
    notAdminReason: "Only admins can switch dungeon portals on or off.",
    failureReason: "Failed to set whether dungeon portals open.",
    run: async (
      request,
      { context, uid },
    ): Promise<SetDungeonPortalsResponse> => {
      const result =
        await context.worldDungeonPortals.setWorldDungeonPortals({
          dungeon_portals: request.dungeon_portals,
          world: request.world ?? null,
          admin_uid: uid,
        });
      if (result.updated.length === 0) {
        return {
          ok: false,
          reason: request.world
            ? `Unknown world '${request.world}' (or it is a dungeon, where rifts never open).`
            : "There are no worlds to set it in.",
        };
      }
      return {
        ok: true,
        dungeon_portals: request.dungeon_portals,
        worlds: result.updated.map((world): WorldId => world.id),
        live_worlds: [...result.live],
      };
    },
  });

export default setDungeonPortals;
