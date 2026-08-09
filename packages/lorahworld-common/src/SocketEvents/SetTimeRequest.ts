// SetTimeRequest.ts
//
// The admin `setTime` command: set a world's daylight cycle phase, or every
// world's at once. The command is sent as positional socket arguments
// (`setTime(daylight_cycle, world?)`) but validated as this object, so the
// server never trusts either argument.

import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetTimeRequestSchema(z: typeof zod) {
  return z
    .object({
      daylight_cycle: z
        .number()
        .min(0)
        .max(1)
        .describe(
          "Time of day to set, in [0, 1]: 0 = sunrise, 0.25 = noon, 0.5 = sunset, 0.75 = midnight.",
        ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set the time in. Omitted (or undefined) means every world on the server.",
        ),
    })
    .strict();
}

export type SetTimeRequest = zod.infer<
  ReturnType<typeof createSetTimeRequestSchema>
>;

/**
 * Acknowledgement of a `setTime` command. Rejections (not an admin, unknown
 * world, invalid phase) carry a reason the caller can show the player.
 */
export function createSetTimeResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        daylight_cycle: z
          .number()
          .min(0)
          .max(1)
          .describe("The phase the worlds were actually set to."),
        worlds: z
          .array(createWorldIdSchema(z))
          .describe("Ids of the worlds whose time was set."),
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

export type SetTimeResponse = zod.infer<
  ReturnType<typeof createSetTimeResponseSchema>
>;
