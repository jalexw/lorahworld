import type { SkillAbility } from "./SkillAbility";
import type { SkillId } from "./SkillId";
import type { SkillModifierId } from "./SkillModifier";
import type { SkillTreeCategoryId, SkillTreeId } from "./SkillTreeId";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";

/** A skill that must reach a rank before another can be learned. */
export interface SkillRequirement {
  readonly skill_id: SkillId;
  readonly rank: number;
}

/** What each rank of a passive skill adds: `per_rank` of one modifier. */
export interface SkillEffect {
  readonly modifier: SkillModifierId;
  readonly per_rank: number;
}

interface SkillDefinitionBase {
  readonly skill_id: SkillId;
  readonly tree_id: SkillTreeId;
  readonly display_name: string;
  /** One sentence on what a rank does (the dialog tooltip and the wiki). */
  readonly description: string;
  /** How many points the skill can take. */
  readonly max_rank: number;
  /**
   * The tree row it sits on, from 1 at the top. A row unlocks once enough
   * points are spent anywhere in the tree (the tree's
   * `tier_point_requirements`).
   */
  readonly tier: number;
  /** Its column in the tree's grid, from 0 (for laying the tree out). */
  readonly column: number;
  /** Skills that must reach a rank first (drawn as the tree's branches). */
  readonly requires: readonly SkillRequirement[];
}

/**
 * A skill that is always on once learned: each rank adds to a modifier the
 * game reads where the tree's discipline is resolved.
 */
export interface PassiveSkillDefinition extends SkillDefinitionBase {
  readonly kind: "passive";
  readonly effect: SkillEffect;
}

/**
 * A skill that teaches an ability: learned with one point, then bound to a
 * weapon of the tree in the inventory (a staff for a school's spells, a
 * sword for a technique), where the player can switch to it and use it.
 *
 * An advanced spell may also need its **grimoire**: the point can only be
 * spent while the player carries that book in their inventory (it is not
 * used up — read, and it can be handed on to teach a friend). Once learned
 * the spell is theirs; the book is only needed to learn it again after a
 * reset.
 */
export interface AbilitySkillDefinition extends SkillDefinitionBase {
  readonly kind: "ability";
  readonly max_rank: 1;
  readonly ability: SkillAbility;
  /** The grimoire item the skill must be learned from, if any. */
  readonly grimoire?: ItemTypeId;
}

export type SkillDefinition = PassiveSkillDefinition | AbilitySkillDefinition;

export type SkillKind = SkillDefinition["kind"];

export function isAbilitySkill(skill: SkillDefinition): skill is AbilitySkillDefinition {
  return skill.kind === "ability";
}

export function isPassiveSkill(skill: SkillDefinition): skill is PassiveSkillDefinition {
  return skill.kind === "passive";
}

/**
 * How a tree earns experience: wounding mobs (a weapon's or a school's
 * hits, `getMobHitExperience`), healing players (`getHealingExperience`),
 * enchanting players (`getEnchantmentExperience`), sprinting
 * (`getSprintExperience`), harvesting ripe crops and full bee hives
 * (each farm block's `harvest.experience`, see `@/Farming`), brewing
 * potions (each potion recipe's `training.experience`, see `@/Crafting`)
 * or fishing (each catch's `experience`, see `@/Fishing`).
 */
export type SkillTreeTraining =
  | "mob_damage"
  | "player_healing"
  | "player_enchanting"
  | "sprinting"
  | "harvesting"
  | "brewing"
  | "fishing";

export interface SkillTreeDefinition {
  readonly tree_id: SkillTreeId;
  readonly display_name: string;
  readonly description: string;
  /** Which group the dialog and the wiki file the tree under. */
  readonly category: SkillTreeCategoryId;
  /**
   * What kind of doing trains the tree (the rate is that source's, in
   * `skill-experience.ts`); informational — each source is wired where its
   * discipline is resolved.
   */
  readonly training: SkillTreeTraining;
  /** How the tree earns experience, for the skills dialog and the wiki. */
  readonly experience_source: string;
  /**
   * Points that must be spent in the tree before each row's skills can be
   * learned; index 0 is row 1 (always 0).
   */
  readonly tier_point_requirements: readonly number[];
  /** How many columns the tree's grid has. */
  readonly column_count: number;
}
