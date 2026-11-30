/**
 * The numbers passive skills add up to. A passive skill's ranks each add
 * `per_rank` of one modifier (see `SkillDefinition.effect`); the game reads
 * the totals where the modifier applies, so a new skill that tunes an
 * existing modifier needs no code at all.
 *
 * Two kinds of modifier, by how the code reading them sums them up (see
 * `sumSkillModifiers`):
 *
 * - **Discipline modifiers** (`spell_*`, `melee_*`) tune what the tree
 *   that grants them trains, and are summed over *that tree only*: every
 *   magic school has a "spell damage" skill, and the fire tree's makes fire
 *   spells hit harder, never water ones (`Combat/spell-modifiers.ts`,
 *   `Combat/melee-modifiers.ts`).
 * - **Character modifiers** (the bow's, the body's, the harvest's, the
 *   potions', the angler's) are summed over every tree, so whichever tree
 *   grants one, it stacks (`Archery/archery-modifiers.ts`,
 *   `PlayerStats/body-modifiers.ts`, `Farming/harvest-modifiers.ts`,
 *   `Potions/alchemy-modifiers.ts`, `Fishing/fishing-modifiers.ts`).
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
  /** Fraction added to the damage of the tree's spells. */
  "spell_damage",
  /** Fraction added to the healing of the tree's spells. */
  "spell_healing",
  /** Fraction taken off the mana the tree's spells cost. */
  "spell_mana_cost",
  /** Fraction taken off the cooldown of the tree's spells. */
  "spell_cooldown",
  /** Fraction added to how long the tree's spells' status effects last. */
  "spell_duration",
  /** Fraction added to the damage of the tree's weapon strikes. */
  "melee_damage",
  /** Fraction taken off the cooldown of the tree's weapon strikes. */
  "melee_cooldown",
  /** Fraction added to the reach of the tree's weapon strikes. */
  "melee_reach",
  /** Fraction added to the sprint stamina pool. */
  "sprint_stamina",
  /** Fraction added to maximum health. */
  "max_health",
  /** Fraction added to the healing eaten food restores. */
  "food_healing",
  /** Fraction taken off every hit the character takes. */
  "damage_reduction",
  /** Fraction added to the produce (grain) a crop harvest yields. */
  "crop_yield",
  /** Fraction added to the honey a full bee hive yields. */
  "honey_yield",
  /** Fraction added to the seeds a crop harvest yields. */
  "seed_yield",
  /** Chance a harvest yields its produce twice over. */
  "double_harvest_chance",
  /** Fraction added to the health and mana a drunk potion restores. */
  "potion_potency",
  /** Fraction added to how long a drunk potion's status effects last. */
  "potion_duration",
  /** Chance a brew yields an extra potion. */
  "extra_potion_chance",
  /** Fraction taken off the wait for a fish to bite. */
  "fishing_bite_wait",
  /** Fraction added to how long a biting fish stays on the hook. */
  "fishing_bite_window",
  /** Fraction added to the odds of rare fish and treasure (and taken off junk). */
  "fishing_luck",
  /** Chance a fish reeled in comes with a second. */
  "double_catch_chance",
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

function modifier(
  modifier_id: SkillModifierId,
  display_name: string,
  format: SkillModifierFormat,
): SkillModifierDefinition {
  return { modifier_id, display_name, format };
}

export const SKILL_MODIFIERS: Record<SkillModifierId, SkillModifierDefinition> = {
  bow_draw_speed: modifier("bow_draw_speed", "Bow draw time", "percent_reduction"),
  arrow_damage: modifier("arrow_damage", "Arrow damage", "percent_bonus"),
  arrow_speed: modifier("arrow_speed", "Arrow speed", "percent_bonus"),
  arrow_drop_reduction: modifier("arrow_drop_reduction", "Arrow drop", "percent_reduction"),
  full_draw_damage: modifier("full_draw_damage", "Full draw damage", "percent_bonus"),
  arrow_save_chance: modifier(
    "arrow_save_chance",
    "Chance to keep an arrow",
    "percent_chance",
  ),
  volley_arrows: modifier("volley_arrows", "Extra arrows on a full draw", "count"),
  spell_damage: modifier("spell_damage", "Spell damage", "percent_bonus"),
  spell_healing: modifier("spell_healing", "Spell healing", "percent_bonus"),
  spell_mana_cost: modifier("spell_mana_cost", "Spell mana cost", "percent_reduction"),
  spell_cooldown: modifier("spell_cooldown", "Spell cooldown", "percent_reduction"),
  spell_duration: modifier("spell_duration", "Spell effect duration", "percent_bonus"),
  melee_damage: modifier("melee_damage", "Strike damage", "percent_bonus"),
  melee_cooldown: modifier("melee_cooldown", "Strike cooldown", "percent_reduction"),
  melee_reach: modifier("melee_reach", "Strike reach", "percent_bonus"),
  sprint_stamina: modifier("sprint_stamina", "Sprint stamina", "percent_bonus"),
  max_health: modifier("max_health", "Maximum health", "percent_bonus"),
  food_healing: modifier("food_healing", "Healing from food", "percent_bonus"),
  damage_reduction: modifier("damage_reduction", "Damage taken", "percent_reduction"),
  crop_yield: modifier("crop_yield", "Crop yield", "percent_bonus"),
  honey_yield: modifier("honey_yield", "Honey yield", "percent_bonus"),
  seed_yield: modifier("seed_yield", "Seeds saved", "percent_bonus"),
  double_harvest_chance: modifier(
    "double_harvest_chance",
    "Chance of a double harvest",
    "percent_chance",
  ),
  potion_potency: modifier("potion_potency", "Potion healing and mana", "percent_bonus"),
  potion_duration: modifier("potion_duration", "Potion effect duration", "percent_bonus"),
  extra_potion_chance: modifier(
    "extra_potion_chance",
    "Chance to brew an extra potion",
    "percent_chance",
  ),
  fishing_bite_wait: modifier("fishing_bite_wait", "Wait for a bite", "percent_reduction"),
  fishing_bite_window: modifier("fishing_bite_window", "Time to reel in a bite", "percent_bonus"),
  fishing_luck: modifier("fishing_luck", "Luck with rare fish and treasure", "percent_bonus"),
  double_catch_chance: modifier(
    "double_catch_chance",
    "Chance of a second fish",
    "percent_chance",
  ),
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
