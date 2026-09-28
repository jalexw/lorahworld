import {
  sumSkillModifiers,
  type PlayerSkills,
  type SkillModifierTotals,
} from "@/SkillTrees";
import { MIN_BOW_DRAW_TIME_MULTIPLIER } from "./archery-constants";

/**
 * What an archer's skills do to their shots, as multipliers and chances the
 * shot math applies (all neutral for a character with no archery skills).
 */
export interface IArcheryModifiers {
  /** Scales the bow's draw time (below 1 is a quicker draw). */
  draw_time_multiplier: number;
  /** Scales every arrow's damage. */
  damage_multiplier: number;
  /** Scales the damage of a fully drawn arrow, on top of the above. */
  full_draw_damage_multiplier: number;
  /** Scales every arrow's launch speed. */
  speed_multiplier: number;
  /** Scales the pull of gravity on arrows in flight. */
  gravity_multiplier: number;
  /** Chance in [0, 1] that a loosed arrow is not used up. */
  arrow_save_chance: number;
  /** Extra arrows a fully drawn shot looses beside the first. */
  volley_arrows: number;
}

export const NEUTRAL_ARCHERY_MODIFIERS: Readonly<IArcheryModifiers> = {
  draw_time_multiplier: 1,
  damage_multiplier: 1,
  full_draw_damage_multiplier: 1,
  speed_multiplier: 1,
  gravity_multiplier: 1,
  arrow_save_chance: 0,
  volley_arrows: 0,
};

/** Turn modifier totals into the archery multipliers, clamped to sane ranges. */
export function archeryModifiersFromTotals(
  totals: SkillModifierTotals,
): IArcheryModifiers {
  return {
    draw_time_multiplier: Math.max(
      MIN_BOW_DRAW_TIME_MULTIPLIER,
      1 - totals.bow_draw_speed,
    ),
    damage_multiplier: 1 + Math.max(0, totals.arrow_damage),
    full_draw_damage_multiplier: 1 + Math.max(0, totals.full_draw_damage),
    speed_multiplier: 1 + Math.max(0, totals.arrow_speed),
    gravity_multiplier: Math.max(0, 1 - totals.arrow_drop_reduction),
    arrow_save_chance: Math.min(1, Math.max(0, totals.arrow_save_chance)),
    volley_arrows: Math.max(0, Math.floor(totals.volley_arrows)),
  };
}

/** What a character's learned skills do to their bow. */
export function resolveArcheryModifiers(
  skills: PlayerSkills | null | undefined,
): IArcheryModifiers {
  return archeryModifiersFromTotals(sumSkillModifiers(skills));
}
