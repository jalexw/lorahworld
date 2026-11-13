// setInventoryOnDeath.ts
//
// Admin command: switch what a killed player's inventory does in a world (or
// every world when none is named). Persisted like setMobSpawning and pushed
// into running workers, where it decides the next death.

import { z } from "zod";
import {
  createSetInventoryOnDeathRequestSchema,
  type SetInventoryOnDeathResponse,
} from "@lorahworld/common/SocketEvents";
import {
  isValidInventoryOnDeathSetting,
  INVENTORY_ON_DEATH_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setInventoryOnDeath: TSocketEventHandler<"setInventoryOnDeath"> =
  createAdminCommandHandler({
    event: "setInventoryOnDeath",
    readRequest: readWorldSettingRequest("inventory_on_death"),
    schema: createSetInventoryOnDeathRequestSchema(z),
    invalidRequestReason: ([inventory_on_death]: readonly unknown[]): string =>
      typeof inventory_on_death === "string" &&
      !isValidInventoryOnDeathSetting(inventory_on_death)
        ? `Unknown inventory-on-death rule '${inventory_on_death}': expected one of ${INVENTORY_ON_DEATH_SETTINGS.join(", ")}.`
        : "Invalid setInventoryOnDeath request.",
    notAdminReason: "Only admins can set what happens to inventories on death.",
    failureReason: "Failed to set what happens to inventories on death.",
    run: async (
      request,
      { context, uid },
    ): Promise<SetInventoryOnDeathResponse> => {
      const result =
        await context.worldInventoryOnDeath.setWorldInventoryOnDeath({
          inventory_on_death: request.inventory_on_death,
          world: request.world ?? null,
          admin_uid: uid,
        });
      if (result.updated.length === 0) {
        return {
          ok: false,
          reason: request.world
            ? `Unknown world '${request.world}'.`
            : "There are no worlds to set the rule in.",
        };
      }
      return {
        ok: true,
        inventory_on_death: request.inventory_on_death,
        worlds: result.updated.map((world): WorldId => world.id),
        live_worlds: [...result.live],
      };
    },
  });

export default setInventoryOnDeath;
