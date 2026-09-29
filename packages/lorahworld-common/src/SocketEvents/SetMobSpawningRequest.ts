// SetMobSpawningRequest.ts
//
// The admin `setMobSpawning` command: switch a world's mob spawning setting
// (`standard` | `peaceful` | `no-mobs`), or every world's at once. Like
// `setTime` the setting is persisted to the world's row *and* pushed into
// any running worker, and flipping a world to a setting that keeps some
// mobs out also clears the ones already in it — "peaceful" means free of
// damage-dealing mobs (the animals stay), "no-mobs" free of every mob, not
// merely "no new ones". The command is sent as positional socket arguments
// (`setMobSpawning(mob_spawning, world?)`) but validated as this object, so
// the server never trusts either argument.

import {
  createMobSpawningSettingSchema,
  createWorldIdSchema,
} from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetMobSpawningRequestSchema(z: typeof zod) {
  return z
    .object({
      mob_spawning: createMobSpawningSettingSchema(z).describe(
        "The mob spawning setting to switch to: 'standard' spawns every mob near living players, 'peaceful' only the passive animals (clearing the monsters already there), 'no-mobs' none at all (clearing every mob already there).",
      ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set the mob spawning in. Omitted (or undefined) means every world on the server.",
        ),
    })
    .strict();
}

export type SetMobSpawningRequest = zod.infer<
  ReturnType<typeof createSetMobSpawningRequestSchema>
>;

/**
 * Acknowledgement of a `setMobSpawning` command. Rejections (not an admin,
 * unknown setting, unknown world) carry a reason the caller can show the
 * player. A success lists the worlds whose setting was written, and
 * separately which of those had a running worker the change reached
 * immediately (the rest pick it up when they next boot).
 */
export function createSetMobSpawningResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        mob_spawning: createMobSpawningSettingSchema(z).describe(
          "The setting the worlds were switched to.",
        ),
        worlds: z
          .array(createWorldIdSchema(z))
          .describe("Ids of the worlds whose setting was written."),
        live_worlds: z
          .array(createWorldIdSchema(z))
          .describe(
            "The subset of `worlds` with a running worker, where the change (and any mob clearing) applied on the next tick.",
          ),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type SetMobSpawningResponse = zod.infer<
  ReturnType<typeof createSetMobSpawningResponseSchema>
>;
