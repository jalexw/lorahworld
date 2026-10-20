// The status effect registry, assembled from `effects/`.

import type {
  StatusEffectDefinition,
  StatusEffectTarget,
} from "./StatusEffectDefinition";
import { statusEffectIds, type StatusEffectId } from "./StatusEffectId";
import { PLAYER_BUFF_STATUS_EFFECTS } from "./effects/player-buffs";
import { MOB_DEBUFF_STATUS_EFFECTS } from "./effects/mob-debuffs";

export const STATUS_EFFECTS: Record<StatusEffectId, StatusEffectDefinition> = {
  ...PLAYER_BUFF_STATUS_EFFECTS,
  ...MOB_DEBUFF_STATUS_EFFECTS,
};

export function getStatusEffectDefinition(effect_id: StatusEffectId): StatusEffectDefinition {
  const definition: StatusEffectDefinition | undefined = STATUS_EFFECTS[effect_id];
  if (!definition) {
    throw new Error(`Unknown status effect: '${String(effect_id)}'`);
  }
  return definition;
}

export function listStatusEffectDefinitions(): readonly StatusEffectDefinition[] {
  return statusEffectIds.map((effect_id) => getStatusEffectDefinition(effect_id));
}

/** The effects that can be laid on players, or on mobs. */
export function listStatusEffectsFor(
  target: StatusEffectTarget,
): readonly StatusEffectDefinition[] {
  return listStatusEffectDefinitions().filter((effect) => effect.target === target);
}

/** The magnitude an effect has when a grant names none (0 for an on/off effect). */
export function getDefaultStatusEffectMagnitude(effect_id: StatusEffectId): number {
  return getStatusEffectDefinition(effect_id).magnitude?.default ?? 0;
}

/** A magnitude as the HUD and the wiki print it: "+35%", "-45%", "40", "6/s". */
export function formatStatusEffectMagnitude(
  effect_id: StatusEffectId,
  magnitude: number,
): string | null {
  const definition = getStatusEffectDefinition(effect_id).magnitude;
  if (!definition) {
    return null;
  }
  const rounded: string = Number.isInteger(magnitude)
    ? String(magnitude)
    : magnitude.toFixed(1).replace(/\.0$/, "");
  switch (definition.format) {
    case "percent_bonus":
      return `+${Math.round(magnitude * 100)}%`;
    case "percent_reduction":
      return `-${Math.round(magnitude * 100)}%`;
    case "points":
      return rounded;
    case "points_per_second":
      return `${rounded}/s`;
  }
}
