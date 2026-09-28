// melee-modifiers.ts
//
// What an attacker's skills do to a strike: the passive skills of the
// strike's own tree (a sword's strikes read swordsmanship; a plain swing
// has no tree and is never tuned) turned into the numbers the swing uses.
// Read by the server's melee resolution and by the client's local
// cooldown gate.

import { sumSkillModifiers, type PlayerSkills } from "@/SkillTrees";
import {
  getMeleeStrikeDefinition,
  type MeleeStrikeDefinition,
  type MeleeStrikeId,
} from "./MeleeStrike";

/** However many cooldown skills stack, a strike never recovers faster than this share. */
export const MIN_MELEE_COOLDOWN_MULTIPLIER = 0.5 as const satisfies number;

/** A strike's numbers once the attacker's skills are applied. */
export interface IResolvedMeleeStrike {
  strike: MeleeStrikeDefinition;
  /** Before the attacker's Attack stat. */
  damage: number;
  range: number;
  arc_radians: number;
  cooldown_seconds: number;
}

export function resolveMeleeStrike(
  strike_id: MeleeStrikeId,
  skills: PlayerSkills | null | undefined,
): IResolvedMeleeStrike {
  const strike: MeleeStrikeDefinition = getMeleeStrikeDefinition(strike_id);
  if (!strike.skill_tree_id) {
    return {
      strike,
      damage: strike.damage,
      range: strike.range,
      arc_radians: strike.arc_radians,
      cooldown_seconds: strike.cooldown_seconds,
    };
  }
  const totals = sumSkillModifiers(skills, strike.skill_tree_id);
  return {
    strike,
    damage: strike.damage * (1 + Math.max(0, totals.melee_damage)),
    range: strike.range * (1 + Math.max(0, totals.melee_reach)),
    arc_radians: strike.arc_radians,
    cooldown_seconds:
      strike.cooldown_seconds *
      Math.max(MIN_MELEE_COOLDOWN_MULTIPLIER, 1 - totals.melee_cooldown),
  };
}
