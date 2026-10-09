// SetBuildingRequest.ts
//
// The admin `setBuilding` command: switch whether players may change a
// world's blocks (`enabled` | `disabled`), or every world's at once. Like
// `setMobSpawning` the setting is persisted to the world's row *and* pushed
// into any running worker, where it decides the next place, break, till or
// sow. Sent as positional socket arguments (`setBuilding(building,
// world?)`) but validated as this object, so the server never trusts
// either argument.

import {
  createBuildingSettingSchema,
  createWorldIdSchema,
} from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetBuildingRequestSchema(z: typeof zod) {
  return z
    .object({
      building: createBuildingSettingSchema(z).describe(
        "The setting to switch to: 'enabled' lets players place and break blocks, till and sow; 'disabled' lets nobody.",
      ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set it in. Omitted (or undefined) means every world on the server.",
        ),
    })
    .strict();
}

export type SetBuildingRequest = zod.infer<
  ReturnType<typeof createSetBuildingRequestSchema>
>;

/**
 * Acknowledgement of a `setBuilding` command. Rejections (not an
 * admin, unknown setting, unknown world) carry a reason the caller can show
 * the player. A success lists the worlds whose setting was written, and
 * separately which of those had a running worker the change reached
 * immediately (the rest pick it up when they next boot).
 */
export function createSetBuildingResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        building: createBuildingSettingSchema(z).describe(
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

export type SetBuildingResponse = zod.infer<
  ReturnType<typeof createSetBuildingResponseSchema>
>;
