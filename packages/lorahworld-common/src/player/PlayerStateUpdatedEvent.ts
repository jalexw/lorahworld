import type { z as zod } from "zod";
import { createPlayerStatsSchema } from "@/PlayerStats/PlayerStatsSchema";
import { createPlayerFrictionMultiplierSchema } from "@/physics/MovementFriction";
import { statusEffectIds } from "@/StatusEffects/StatusEffectId";
import { MAX_STATUS_EFFECTS_PER_ENTITY } from "@/StatusEffects/StatusEffectInstance";
import { createGameModeIdSchema } from "@/GameModes/GameModeId";

/**
 * A status effect on a player as clients see it: which, the server tick it
 * wears off at, and how strong it is (absent for the effect's default).
 */
export function createPlayerStatusEffectWireSchema(z: typeof zod) {
  return z
    .object({
      effect_id: z.enum(statusEffectIds),
      expires_tick: z.number().int().nonnegative(),
      magnitude: z.number().nonnegative().optional(),
    })
    .strict();
}

export type PlayerStatusEffectWire = zod.infer<
  ReturnType<typeof createPlayerStatusEffectWireSchema>
>;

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
       * The player's own scale on the world's movement friction (1 = the
       * world's friction, 0 = frictionless under a spell); the client feeds
       * it into prediction so it matches the server's simulation.
       */
      friction_multiplier: createPlayerFrictionMultiplierSchema(z),
      /**
       * Health still owed by an active regeneration effect (eaten food);
       * absent when nothing is regenerating. Lets the HUD show mending.
       */
      health_regen_remaining: z.number().positive().optional(),
      /**
       * Seconds of breath left while the player's head is (or has just
       * been) under water; absent when their breath is full. Lets the HUD
       * show the breath running out.
       */
      breath: z.number().nonnegative().optional(),
      /**
       * The status effects on the player (haste, a barrier, water walking —
       * see `@/StatusEffects`); absent when none. The client predicts with
       * the movement ones and the HUD shows them all.
       */
      status_effects: z
        .array(createPlayerStatusEffectWireSchema(z))
        .max(MAX_STATUS_EFFECTS_PER_ENTITY)
        .optional(),
      /**
       * The player's game mode (see `@/GameModes`); absent in survival.
       * Every client hides a player whose mode is unseen (a spectator), and
       * the player's own client predicts with the mode's movement.
       */
      game_mode: createGameModeIdSchema(z).optional(),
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
      friction_multiplier: true,
    })
    .strict();
}

export type PlayerStateUpdatedEvent = zod.infer<
  ReturnType<typeof createPlayerStateUpdatedEventSchema>
>;
