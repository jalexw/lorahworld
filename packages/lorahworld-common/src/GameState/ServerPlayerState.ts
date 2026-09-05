import { z } from "zod";
import { createPlayerFrictionMultiplierSchema } from "@/physics/MovementFriction";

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
    /**
     * Scales the world's ground / air friction for this player alone: absent
     * or 1 leaves the world's friction untouched, 0 makes them frictionless.
     * The hook for a spell or ability (a haste or ice-skating effect sets it
     * and later restores it); broadcast so the client predicts with it.
     */
    friction_multiplier: createPlayerFrictionMultiplierSchema(z).optional(),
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
