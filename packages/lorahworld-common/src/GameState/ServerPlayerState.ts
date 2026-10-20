import { z } from "zod";
import { createPlayerFrictionMultiplierSchema } from "@/physics/MovementFriction";
import { bowIds } from "@/Archery/BowDefinition";
import { spellIds } from "@/Combat/spells/SpellId";
import { statusEffectListSchema } from "@/StatusEffects/StatusEffectInstance";

/**
 * An active health regeneration effect (from eating food): `remaining` is
 * how much health is still owed and `per_tick` how fast it is paid out.
 * Cleared once nothing remains, and gone with the state on respawn.
 */
export const playerHealthRegenSchema = z
  .object({
    remaining: z.number().nonnegative(),
    per_tick: z.number().positive(),
  })
  .required({ remaining: true, per_tick: true })
  .strict();

export type PlayerHealthRegen = z.infer<typeof playerHealthRegenSchema>;

/**
 * A bow the player is drawing: which bow, the inventory slot it was drawn
 * from (the release checks the bow is still there) and the server tick the
 * draw began on, which the release measures the draw's strength from.
 * Cleared by the release, and gone with the state on respawn.
 */
export const playerBowDrawSchema = z
  .object({
    bow_id: z.enum(bowIds),
    inventory_slot: z.number().int().nonnegative(),
    started_tick: z.number().int().nonnegative(),
  })
  .required({ bow_id: true, inventory_slot: true, started_tick: true })
  .strict();

export type PlayerBowDraw = z.infer<typeof playerBowDrawSchema>;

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
     * Per spell with a `recast_seconds` (a buff, a great strike): the
     * server tick at which that spell itself may be cast again. A spell
     * absent here waits only on `cast_ready_tick`.
     */
    spell_recast_ticks: z.record(z.enum(spellIds), z.number().nonnegative().int()).optional(),
    /**
     * The status effects on the player (haste, a barrier, water walking —
     * see `@/StatusEffects`), each with the tick it wears off. Gone with the
     * state on respawn, so death ends them all.
     */
    status_effects: statusEffectListSchema.optional(),
    /**
     * Scales the world's ground / air friction for this player alone: absent
     * or 1 leaves the world's friction untouched, 0 makes them frictionless.
     * The hook for a spell or ability (a haste or ice-skating effect sets it
     * and later restores it); broadcast so the client predicts with it.
     */
    friction_multiplier: createPlayerFrictionMultiplierSchema(z).optional(),
    /** Health still being restored by eaten food, if any. */
    health_regen: playerHealthRegenSchema.optional(),
    /** The bow the player is drawing, if any. */
    bow_draw: playerBowDrawSchema.optional(),
    /**
     * Seconds of sprinting banked towards the stamina tree's next grant of
     * experience (paid out in whole `SPRINT_EXPERIENCE_GRANT_SECONDS`
     * stretches; see `simulation/apply-stamina-training.ts`).
     */
    sprint_training_seconds: z.number().nonnegative().optional(),
    /**
     * Seconds of breath left while the player's head is under water (see
     * `physics/water/breath.ts`); absent is a full breath.
     */
    breath: z.number().nonnegative().optional(),
    /** Seconds spent out of breath towards the next drowning hit, while drowning. */
    drowning_seconds: z.number().nonnegative().optional(),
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
