import { z } from "zod";
import { createCombatEntityRefSchema } from "@/Combat/CombatEntityRef";
import { skillTreeIds } from "@/SkillTrees/SkillTreeId";
import { statusEffectIds, type StatusEffectId } from "./StatusEffectId";

/** The most effects one entity carries at once (bounds the schemas). */
export const MAX_STATUS_EFFECTS_PER_ENTITY = 16 as const satisfies number;

/**
 * One status effect on a player or a mob in the server game state: which
 * effect, the server tick it wears off at (it is active while the tick is
 * below it), how strong it is (a barrier's damage still to absorb, a burn's
 * damage per second; absent for the effect's default) and, for an effect
 * that wounds over time, who laid it and the tree its damage trains.
 */
export const statusEffectInstanceSchema = z
  .object({
    effect_id: z.enum(statusEffectIds),
    expires_tick: z.number().int().nonnegative(),
    magnitude: z.number().finite().nonnegative().optional(),
    source: createCombatEntityRefSchema(z).optional(),
    skill_tree_id: z.enum(skillTreeIds).optional(),
  })
  .required({ effect_id: true, expires_tick: true })
  .strict();

export type StatusEffectInstance = z.infer<typeof statusEffectInstanceSchema>;

export const statusEffectListSchema = z
  .array(statusEffectInstanceSchema)
  .max(MAX_STATUS_EFFECTS_PER_ENTITY);

/** An entity's effects, as stored: absent when it carries none. */
export type StatusEffectList = readonly StatusEffectInstance[] | undefined;

/**
 * Anything the read helpers can look an effect up in: a stored list, or
 * the lighter one a client receives (effect, expiry, magnitude).
 */
export interface IStatusEffectReading {
  readonly effect_id: StatusEffectId;
  readonly magnitude?: number;
}

/** A list of effects to read from (absent: none). */
export type TStatusEffectReadings = readonly IStatusEffectReading[] | undefined;
