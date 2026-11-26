// SetPvpRequest.ts
//
// The admin `setPvp` command: switch whether players may hurt each other in
// a world (`enabled` | `disabled`), or in every world at once. Like
// `setMobSpawning` the setting is persisted to the world's row *and* pushed
// into any running worker, where it decides the next blow one player
// strikes another. Sent as positional socket arguments (`setPvp(pvp,
// world?)`) but validated as this object, so the server never trusts
// either argument.

import {
  createPvpSettingSchema,
  createWorldIdSchema,
} from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetPvpRequestSchema(z: typeof zod) {
  return z
    .object({
      pvp: createPvpSettingSchema(z).describe(
        "The setting to switch to: 'enabled' lets players hurt each other; 'disabled' lets their strikes and damaging projectiles pass through other players.",
      ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set it in. Omitted (or undefined) means every world on the server.",
        ),
    })
    .strict();
}

export type SetPvpRequest = zod.infer<
  ReturnType<typeof createSetPvpRequestSchema>
>;

/**
 * Acknowledgement of a `setPvp` command. Rejections (not an
 * admin, unknown setting, unknown world) carry a reason the caller can show
 * the player. A success lists the worlds whose setting was written, and
 * separately which of those had a running worker the change reached
 * immediately (the rest pick it up when they next boot).
 */
export function createSetPvpResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        pvp: createPvpSettingSchema(z).describe(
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

export type SetPvpResponse = zod.infer<
  ReturnType<typeof createSetPvpResponseSchema>
>;
