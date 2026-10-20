// skill-points.ts
//
// Spending a tree's points and taking them back — pure functions of the
// progress, shared by the server (which decides) and the skills dialog
// (which greys out what the server would refuse).

import { isAbilitySkill, type SkillDefinition } from "./SkillDefinition";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { SkillId } from "./SkillId";
import type { SkillTreeId } from "./SkillTreeId";
import {
  getSkillRank,
  type SkillTreeProgress,
} from "./SkillTreeProgress";
import {
  getSkillDefinition,
  getSkillTreeDefinition,
  listSkillsInTree,
} from "./skill-registry";
import { getSkillTreeLevel } from "./skill-levels";

/** Points spent in a tree: the sum of its skills' ranks. */
export function getSkillPointsSpent(
  tree_id: SkillTreeId,
  progress: SkillTreeProgress,
): number {
  return listSkillsInTree(tree_id).reduce(
    (total, skill) => total + getSkillRank(progress, skill.skill_id),
    0,
  );
}

/** Points earned in a tree (one per level) not yet spent. */
export function getSkillPointsAvailable(
  tree_id: SkillTreeId,
  progress: SkillTreeProgress,
): number {
  return Math.max(
    0,
    getSkillTreeLevel(tree_id, progress.experience) -
      getSkillPointsSpent(tree_id, progress),
  );
}

/** Points that must be spent in the skill's tree before its row unlocks. */
export function getSkillTierPointRequirement(skill: SkillDefinition): number {
  const requirements = getSkillTreeDefinition(skill.tree_id).tier_point_requirements;
  return requirements[skill.tier - 1] ?? requirements[requirements.length - 1] ?? 0;
}

/** Why a point cannot go into a skill right now. */
export type TSkillPointRefusal =
  /** The skill belongs to another tree. */
  | "wrong_tree"
  /** Already at its highest rank. */
  | "max_rank"
  /** No unspent points in the tree. */
  | "no_points"
  /** Not enough points spent in the tree to reach the skill's row. */
  | "tier_locked"
  /** A prerequisite skill has not reached its rank. */
  | "requires_skill"
  /** The skill is learned from a grimoire the player is not carrying. */
  | "needs_grimoire";

export type TSkillPointCheck =
  | { ok: true }
  | { ok: false; reason: TSkillPointRefusal };

/**
 * What the learner has with them, for the skills learned from a grimoire:
 * whether they carry an item of the type. Omitted, they carry nothing.
 */
export interface ISkillPointSpendContext {
  readonly hasItem?: (item_type_id: ItemTypeId) => boolean;
}

/** The grimoire a skill must be learned from, if any. */
export function getSkillGrimoire(skill: SkillDefinition): ItemTypeId | null {
  return isAbilitySkill(skill) ? (skill.grimoire ?? null) : null;
}

/**
 * Whether one more point can go into a skill. Structural reasons (the row,
 * the prerequisites, the cap, a grimoire not carried) are reported before
 * the lack of points, so the dialog can tell "locked" apart from "earn
 * more experience".
 */
export function checkSkillPointSpend(
  tree_id: SkillTreeId,
  progress: SkillTreeProgress,
  skill_id: SkillId,
  context: ISkillPointSpendContext = {},
): TSkillPointCheck {
  const skill: SkillDefinition = getSkillDefinition(skill_id);
  if (skill.tree_id !== tree_id) {
    return { ok: false, reason: "wrong_tree" };
  }
  if (getSkillRank(progress, skill_id) >= skill.max_rank) {
    return { ok: false, reason: "max_rank" };
  }
  if (getSkillPointsSpent(tree_id, progress) < getSkillTierPointRequirement(skill)) {
    return { ok: false, reason: "tier_locked" };
  }
  for (const requirement of skill.requires) {
    if (getSkillRank(progress, requirement.skill_id) < requirement.rank) {
      return { ok: false, reason: "requires_skill" };
    }
  }
  const grimoire: ItemTypeId | null = getSkillGrimoire(skill);
  if (grimoire && !context.hasItem?.(grimoire)) {
    return { ok: false, reason: "needs_grimoire" };
  }
  if (getSkillPointsAvailable(tree_id, progress) <= 0) {
    return { ok: false, reason: "no_points" };
  }
  return { ok: true };
}

/**
 * The progress with one more point in the skill, or null when the point
 * cannot go there (see {@link checkSkillPointSpend}).
 */
export function spendSkillPoint(
  tree_id: SkillTreeId,
  progress: SkillTreeProgress,
  skill_id: SkillId,
  context: ISkillPointSpendContext = {},
): SkillTreeProgress | null {
  if (!checkSkillPointSpend(tree_id, progress, skill_id, context).ok) {
    return null;
  }
  return {
    experience: progress.experience,
    ranks: { ...progress.ranks, [skill_id]: getSkillRank(progress, skill_id) + 1 },
  };
}

/**
 * Every point in the tree taken back to spend again; the experience (and
 * so the level) is kept.
 */
export function resetSkillTreeRanks(progress: SkillTreeProgress): SkillTreeProgress {
  return { experience: progress.experience, ranks: {} };
}
