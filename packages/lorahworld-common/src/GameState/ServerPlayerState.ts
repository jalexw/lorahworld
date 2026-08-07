import { z } from "zod";

export const serverPlayerStateSchema = z
  .object({
    uid: z.string().uuid(),
    health: z.number().nonnegative(),
    max_health: z.number(),
    mana: z.number().nonnegative(),
    max_mana: z.number(),
    /** Server tick at which this player may swing a melee weapon again. */
    melee_ready_tick: z.number().nonnegative().int().optional(),
    /** Server tick at which this player may cast a spell again. */
    cast_ready_tick: z.number().nonnegative().int().optional(),
  })
  .required({
    uid: true,
    health: true,
    max_health: true,
    mana: true,
    max_mana: true,
  })
  .strict();

export type ServerPlayerState = z.infer<typeof serverPlayerStateSchema>;
