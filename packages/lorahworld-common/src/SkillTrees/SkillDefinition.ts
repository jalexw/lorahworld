import type { SkillId } from "./SkillId";
import type { SkillModifierId } from "./SkillModifier";
import type { SkillTreeId } from "./SkillTreeId";

/** A skill that must reach a rank before another can be learned. */
export interface SkillRequirement {
  readonly skill_id: SkillId;
  readonly rank: number;
}

/** What each rank of a skill adds: `per_rank` of one modifier. */
export interface SkillEffect {
  readonly modifier: SkillModifierId;
  readonly per_rank: number;
}

export interface SkillDefinition {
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
  readonly effect: SkillEffect;
}

export interface SkillTreeDefinition {
  readonly tree_id: SkillTreeId;
  readonly display_name: string;
  readonly description: string;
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
