import type { StatusEffectId } from "./StatusEffectId";

/**
 * A status effect a spell lays on whoever it reaches: which effect, for how
 * long (before the caster's skills stretch it) and how strongly (the
 * effect's default when omitted).
 */
export interface IStatusEffectGrant {
  readonly effect_id: StatusEffectId;
  readonly duration_seconds: number;
  readonly magnitude?: number;
}
