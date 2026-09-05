import type { z as zod } from "zod";
import { createPlayerStatsSchema } from "@/PlayerStats/PlayerStatsSchema";

export function createPlayerStateUpdatedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerStateUpdated"),
      uid: z.string().uuid(),
      server_tick: z.number().nonnegative().int(),
      health: z.number().nonnegative(),
      /** Stamina-scaled, so it can differ per player from the config's max. */
      max_health: z.number().nonnegative(),
      mana: z.number().nonnegative(),
      max_mana: z.number().nonnegative(),
      /** The player's current stat block (see the PlayerStats registry). */
      stats: createPlayerStatsSchema(z),
      /**
       * Health still owed by an active regeneration effect (eaten food);
       * absent when nothing is regenerating. Lets the HUD show mending.
       */
      health_regen_remaining: z.number().positive().optional(),
    })
    .required({
      type: true,
      uid: true,
      server_tick: true,
      health: true,
      max_health: true,
      mana: true,
      max_mana: true,
      stats: true,
    })
    .strict();
}

export type PlayerStateUpdatedEvent = zod.infer<
  ReturnType<typeof createPlayerStateUpdatedEventSchema>
>;
