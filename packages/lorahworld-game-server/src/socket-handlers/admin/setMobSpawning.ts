// setMobSpawning.ts
//
// Admin command: switch a world's mob spawning setting (or every world's
// when none is named). Persisted like setTime and pushed into running
// workers, where 'peaceful' also clears the world's monsters and 'no-mobs'
// every mob.

import { z } from "zod";
import {
  createSetMobSpawningRequestSchema,
  type SetMobSpawningResponse,
} from "@lorahworld/common/SocketEvents";
import {
  isValidMobSpawningSetting,
  MOB_SPAWNING_SETTINGS,
  type WorldId,
} from "@lorahworld/common/WorldDefinition";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setMobSpawning: TSocketEventHandler<"setMobSpawning"> =
  createAdminCommandHandler({
    event: "setMobSpawning",
    readRequest: readWorldSettingRequest("mob_spawning"),
    schema: createSetMobSpawningRequestSchema(z),
    invalidRequestReason: ([mob_spawning]: readonly unknown[]): string =>
      typeof mob_spawning === "string" &&
      !isValidMobSpawningSetting(mob_spawning)
        ? `Unknown mob spawning setting '${mob_spawning}': expected one of ${MOB_SPAWNING_SETTINGS.join(", ")}.`
        : "Invalid setMobSpawning request.",
    notAdminReason: "Only admins can set mob spawning.",
    failureReason: "Failed to set mob spawning.",
    run: async (
      request,
      { context, uid },
    ): Promise<SetMobSpawningResponse> => {
      const result = await context.worldMobSpawning.setWorldMobSpawning({
        mob_spawning: request.mob_spawning,
        world: request.world ?? null,
        admin_uid: uid,
      });
      if (result.updated.length === 0) {
        return {
          ok: false,
          reason: request.world
            ? `Unknown world '${request.world}'.`
            : "There are no worlds to set mob spawning in.",
        };
      }
      return {
        ok: true,
        mob_spawning: request.mob_spawning,
        worlds: result.updated.map((world): WorldId => world.id),
        live_worlds: [...result.live],
      };
    },
  });

export default setMobSpawning;
