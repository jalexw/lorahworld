// SetInventoryOnDeathRequest.ts
//
// The admin `setInventoryOnDeath` command: switch a world's
// inventory-on-death rule (`keep_all` | `drop_all` | `keep_equipment`), or
// every world's at once. Like `setMobSpawning` the rule is persisted to the
// world's row *and* pushed into any running worker, where it decides what
// the next death drops. Sent as positional socket arguments
// (`setInventoryOnDeath(inventory_on_death, world?)`) but validated as this
// object, so the server never trusts either argument.

import {
  createInventoryOnDeathSettingSchema,
  createWorldIdSchema,
} from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetInventoryOnDeathRequestSchema(z: typeof zod) {
  return z
    .object({
      inventory_on_death: createInventoryOnDeathSettingSchema(z).describe(
        "The rule to switch to: 'keep_all' loses nothing on death, 'drop_all' drops every stack where the player fell, 'keep_equipment' drops blocks and resources but keeps weapons, tools and spell foci.",
      ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set the rule in. Omitted (or undefined) means every world on the server.",
        ),
    })
    .strict();
}

export type SetInventoryOnDeathRequest = zod.infer<
  ReturnType<typeof createSetInventoryOnDeathRequestSchema>
>;

/**
 * Acknowledgement of a `setInventoryOnDeath` command. Rejections (not an
 * admin, unknown rule, unknown world) carry a reason the caller can show
 * the player. A success lists the worlds whose rule was written, and
 * separately which of those had a running worker the change reached
 * immediately (the rest pick it up when they next boot).
 */
export function createSetInventoryOnDeathResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        inventory_on_death: createInventoryOnDeathSettingSchema(z).describe(
          "The rule the worlds were switched to.",
        ),
        worlds: z
          .array(createWorldIdSchema(z))
          .describe("Ids of the worlds whose rule was written."),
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

export type SetInventoryOnDeathResponse = zod.infer<
  ReturnType<typeof createSetInventoryOnDeathResponseSchema>
>;
