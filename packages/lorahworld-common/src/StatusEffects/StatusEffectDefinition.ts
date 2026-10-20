import type { StatusEffectId } from "./StatusEffectId";

/** Who an effect can be laid on: players (buffs) or mobs (debuffs). */
export type StatusEffectTarget = "player" | "mob";

/**
 * How an effect's magnitude reads, for the HUD and the wiki: a bonus
 * ("+35%"), a reduction ("-35%"), a pool of points ("40") or a rate
 * ("6 per second").
 */
export type StatusEffectMagnitudeFormat =
  | "percent_bonus"
  | "percent_reduction"
  | "points"
  | "points_per_second";

export interface StatusEffectMagnitude {
  readonly format: StatusEffectMagnitudeFormat;
  /** What the magnitude changes, e.g. "Movement speed". */
  readonly label: string;
  /** Used when a grant names no magnitude of its own. */
  readonly default: number;
}

export interface StatusEffectDefinition {
  readonly effect_id: StatusEffectId;
  readonly display_name: string;
  /** One sentence on what it does while it lasts. */
  readonly description: string;
  /**
   * Public asset path of its 16×16 pixel-art icon (under the client's
   * `public/effects/`), shown on the HUD and in the wiki.
   */
  readonly icon_path: string;
  readonly target: StatusEffectTarget;
  /**
   * What its strength is and how it reads — or null for an effect that is
   * simply on or off (footing on water, being bound).
   */
  readonly magnitude: StatusEffectMagnitude | null;
}
