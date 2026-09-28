/**
 * The numbers skills add up to. A skill's ranks each add `per_rank` of one
 * modifier (see `SkillDefinition.effect`); the game reads the totals where
 * the modifier applies (`Archery/archery-modifiers.ts` for the bow ones), so
 * a new skill that tunes an existing modifier needs no code at all.
 */
export const skillModifierIds = [
  /** Fraction taken off a bow's draw time. */
  "bow_draw_speed",
  /** Fraction added to an arrow's damage. */
  "arrow_damage",
  /** Fraction added to an arrow's launch speed. */
  "arrow_speed",
  /** Fraction taken off the pull of gravity on an arrow in flight. */
  "arrow_drop_reduction",
  /** Fraction added to a fully drawn arrow's damage (on top of `arrow_damage`). */
  "full_draw_damage",
  /** Chance a loosed arrow is not used up. */
  "arrow_save_chance",
  /** Extra arrows a fully drawn shot looses, fanned beside the first. */
  "volley_arrows",
] as const satisfies readonly string[];

export type SkillModifierId = (typeof skillModifierIds)[number];

/** How a modifier's total reads: "-30%", "+20%", "40%" or "+2". */
export type SkillModifierFormat =
  | "percent_reduction"
  | "percent_bonus"
  | "percent_chance"
  | "count";

export interface SkillModifierDefinition {
  readonly modifier_id: SkillModifierId;
  /** What the number changes, e.g. "Bow draw time". */
  readonly display_name: string;
  readonly format: SkillModifierFormat;
}

export const SKILL_MODIFIERS: Record<SkillModifierId, SkillModifierDefinition> = {
  bow_draw_speed: {
    modifier_id: "bow_draw_speed",
    display_name: "Bow draw time",
    format: "percent_reduction",
  },
  arrow_damage: {
    modifier_id: "arrow_damage",
    display_name: "Arrow damage",
    format: "percent_bonus",
  },
  arrow_speed: {
    modifier_id: "arrow_speed",
    display_name: "Arrow speed",
    format: "percent_bonus",
  },
  arrow_drop_reduction: {
    modifier_id: "arrow_drop_reduction",
    display_name: "Arrow drop",
    format: "percent_reduction",
  },
  full_draw_damage: {
    modifier_id: "full_draw_damage",
    display_name: "Full draw damage",
    format: "percent_bonus",
  },
  arrow_save_chance: {
    modifier_id: "arrow_save_chance",
    display_name: "Chance to keep an arrow",
    format: "percent_chance",
  },
  volley_arrows: {
    modifier_id: "volley_arrows",
    display_name: "Extra arrows on a full draw",
    format: "count",
  },
};

export function getSkillModifierDefinition(
  modifier_id: SkillModifierId,
): SkillModifierDefinition {
  const definition = SKILL_MODIFIERS[modifier_id];
  if (!definition) {
    throw new Error(`Unknown skill modifier: '${String(modifier_id)}'`);
  }
  return definition;
}

/** A modifier total as the skills dialog and the wiki print it. */
export function formatSkillModifierValue(
  modifier_id: SkillModifierId,
  value: number,
): string {
  const percent: string = `${Math.round(value * 100)}%`;
  switch (getSkillModifierDefinition(modifier_id).format) {
    case "percent_reduction":
      return `-${percent}`;
    case "percent_bonus":
      return `+${percent}`;
    case "percent_chance":
      return percent;
    case "count":
      return `+${value}`;
  }
}
