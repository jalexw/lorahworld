// SetDungeonPortalsRequest.ts
//
// The admin `setDungeonPortals` command: switch whether rifts to dungeons
// open in a world (`enabled` | `disabled`), or in every world at once
// (dungeon worlds excepted — rifts never open inside a dungeon). Like
// `setInventoryOnDeath` the setting is persisted to the world's row *and*
// pushed into any running worker; disabling also closes the rifts standing
// open there. Sent as positional socket arguments
// (`setDungeonPortals(dungeon_portals, world?)`) but validated as this
// object, so the server never trusts either argument.

import {
  createDungeonPortalsSettingSchema,
  createWorldIdSchema,
} from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetDungeonPortalsRequestSchema(z: typeof zod) {
  return z
    .object({
      dungeon_portals: createDungeonPortalsSettingSchema(z).describe(
        "The setting to switch to: 'enabled' opens rifts to dungeons near players now and then, 'disabled' never does (and closes the open ones).",
      ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set it in. Omitted (or undefined) means every world on the server but the dungeons.",
        ),
    })
    .strict();
}

export type SetDungeonPortalsRequest = zod.infer<
  ReturnType<typeof createSetDungeonPortalsRequestSchema>
>;

/**
 * Acknowledgement of a `setDungeonPortals` command. Rejections (not an
 * admin, unknown setting, unknown world, a dungeon world) carry a reason
 * the caller can show the player. A success lists the worlds whose setting
 * was written, and separately which of those had a running worker the
 * change reached immediately (the rest pick it up when they next boot).
 */
export function createSetDungeonPortalsResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        dungeon_portals: createDungeonPortalsSettingSchema(z).describe(
          "The setting the worlds were switched to.",
        ),
        worlds: z
          .array(createWorldIdSchema(z))
          .describe("Ids of the worlds whose setting was written."),
        live_worlds: z
          .array(createWorldIdSchema(z))
          .describe(
            "The subset of `worlds` with a running worker, where the change applied on the next tick.",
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

export type SetDungeonPortalsResponse = zod.infer<
  ReturnType<typeof createSetDungeonPortalsResponseSchema>
>;
