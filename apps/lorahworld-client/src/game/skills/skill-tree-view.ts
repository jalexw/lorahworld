// skill-tree-view.ts
//
// What the skills dialog draws for one tree, worked out from the player's
// progress by the shared rules (`@lorahworld/common/SkillTrees`): the
// tree's level and points, and per skill its rank, whether a point can go
// into it now (and why not), what it does, and the branches between
// skills. Pure, so the dialog is a thin renderer and this is unit tested.

import {
  checkSkillPointSpend,
  formatSkillModifierValue,
  getSkillDefinition,
  getSkillModifierDefinition,
  getSkillPointsAvailable,
  getSkillPointsSpent,
  getSkillRank,
  getSkillTierPointRequirement,
  getSkillTreeDefinition,
  getSkillTreeLevelProgress,
  getSkillTreeTierCount,
  getSkillGrimoire,
  listSkillsInTree,
  type ISkillPointSpendContext,
  type ISkillTreeLevelProgress,
  type SkillDefinition,
  type SkillId,
  type SkillTreeDefinition,
  type SkillTreeId,
  type SkillTreeProgress,
} from "@lorahworld/common/SkillTrees";
import { getItemTypeDefinition, type ItemTypeId } from "@lorahworld/common/Inventory";
import {
  formatWeaponList,
  listAbilityWeaponNames,
  summarizeAbility,
  type IAbilitySummary,
} from "@/game/abilities/ability-summary";

/**
 * - `maxed`: every rank learned.
 * - `learnable`: a point can go in right now.
 * - `needs_points`: unlocked, but the tree has no point to spend.
 * - `locked`: its row or a prerequisite is not reached yet, or its grimoire
 *   is not carried.
 */
export type SkillNodeState = "maxed" | "learnable" | "needs_points" | "locked";

export interface ISkillNodeView {
  skill: SkillDefinition;
  rank: number;
  state: SkillNodeState;
  /** What its ranks add up to now, e.g. "Bow draw time -20%" (null at rank 0). */
  current_effect: string | null;
  /** What the next rank would make it, e.g. "-30%" (null once maxed). */
  next_effect: string | null;
  /** Why it is locked, e.g. "Needs 3 points in Archery" (null otherwise). */
  lock_reason: string | null;
  /**
   * For an ability skill: what it teaches (name, icon, numbers) and where
   * it goes once learned ("a Fire Staff"); null for a passive.
   */
  ability: (IAbilitySummary & { weapons: string }) | null;
  /**
   * For a skill learned from a grimoire: the book, and whether the player
   * carries it now; null for every other skill.
   */
  grimoire: ISkillGrimoireView | null;
}

export interface ISkillGrimoireView {
  item_type_id: ItemTypeId;
  display_name: string;
  icon_path: string;
  carried: boolean;
}

/** Where grimoires are found, for the dialog's lock reason and the wiki. */
export const GRIMOIRE_SOURCES_TEXT =
  "found in the hoards cleared dungeons leave and in castle treasure";

export interface ISkillEdgeView {
  from: SkillId;
  to: SkillId;
  /** Whether the prerequisite's rank has been reached. */
  met: boolean;
}

export interface ISkillTreeView {
  tree: SkillTreeDefinition;
  level: ISkillTreeLevelProgress;
  points_available: number;
  points_spent: number;
  tier_count: number;
  nodes: ISkillNodeView[];
  edges: ISkillEdgeView[];
}

function describeEffect(skill: SkillDefinition, rank: number): string {
  if (skill.kind === "ability") {
    return rank > 0 ? "Learned" : "Learn it";
  }
  return formatSkillModifierValue(skill.effect.modifier, skill.effect.per_rank * rank);
}

/** What a rank adds up to now, e.g. "Bow draw time -20%", or where an ability goes. */
function describeCurrentEffect(
  skill: SkillDefinition,
  rank: number,
  weapons: string,
): string | null {
  if (rank <= 0) {
    return null;
  }
  if (skill.kind === "ability") {
    return `Learned — bind it to ${weapons} in your inventory (I)`;
  }
  return `${getSkillModifierDefinition(skill.effect.modifier).display_name} ${describeEffect(skill, rank)}`;
}

function describeLock(
  tree: SkillTreeDefinition,
  skill: SkillDefinition,
  progress: SkillTreeProgress,
  grimoire: ISkillGrimoireView | null,
): string | null {
  const tierPoints: number = getSkillTierPointRequirement(skill);
  if (getSkillPointsSpent(tree.tree_id, progress) < tierPoints) {
    return `Needs ${tierPoints} points spent in ${tree.display_name}`;
  }
  const missing = skill.requires.filter(
    (requirement) => getSkillRank(progress, requirement.skill_id) < requirement.rank,
  );
  if (missing.length === 0) {
    return grimoire && !grimoire.carried
      ? `Needs the ${grimoire.display_name} in your inventory — ${GRIMOIRE_SOURCES_TEXT}`
      : null;
  }
  return `Needs ${missing
    .map(
      (requirement) =>
        `${getSkillDefinition(requirement.skill_id).display_name} ${requirement.rank}`,
    )
    .join(" and ")}`;
}

function describeGrimoire(
  skill: SkillDefinition,
  context: ISkillPointSpendContext,
): ISkillGrimoireView | null {
  const item_type_id: ItemTypeId | null = getSkillGrimoire(skill);
  if (!item_type_id) {
    return null;
  }
  const item = getItemTypeDefinition(item_type_id);
  return {
    item_type_id,
    display_name: item.display_name,
    icon_path: item.icon_path,
    carried: context.hasItem?.(item_type_id) ?? false,
  };
}

/**
 * The view of one tree. `context` says what the player carries — a skill
 * learned from a grimoire is learnable only with the book in hand.
 */
export function buildSkillTreeView(
  tree_id: SkillTreeId,
  progress: SkillTreeProgress,
  context: ISkillPointSpendContext = {},
): ISkillTreeView {
  const tree: SkillTreeDefinition = getSkillTreeDefinition(tree_id);
  const nodes: ISkillNodeView[] = listSkillsInTree(tree_id).map((skill) => {
    const rank: number = getSkillRank(progress, skill.skill_id);
    const check = checkSkillPointSpend(tree_id, progress, skill.skill_id, context);
    const grimoire: ISkillGrimoireView | null = describeGrimoire(skill, context);
    const state: SkillNodeState = check.ok
      ? "learnable"
      : check.reason === "max_rank"
        ? "maxed"
        : check.reason === "no_points"
          ? "needs_points"
          : "locked";
    const weapons: string = formatWeaponList(listAbilityWeaponNames(skill.tree_id));
    return {
      skill,
      rank,
      state,
      current_effect: describeCurrentEffect(skill, rank, weapons),
      // An ability has no next rank to preview: its card shows what it teaches
      next_effect:
        skill.kind === "passive" && rank < skill.max_rank
          ? describeEffect(skill, rank + 1)
          : null,
      lock_reason: state === "locked" ? describeLock(tree, skill, progress, grimoire) : null,
      ability:
        skill.kind === "ability" ? { ...summarizeAbility(skill.ability), weapons } : null,
      grimoire,
    };
  });
  const edges: ISkillEdgeView[] = nodes.flatMap(({ skill }) =>
    skill.requires.map((requirement) => ({
      from: requirement.skill_id,
      to: skill.skill_id,
      met: getSkillRank(progress, requirement.skill_id) >= requirement.rank,
    })),
  );
  return {
    tree,
    level: getSkillTreeLevelProgress(tree_id, progress.experience),
    points_available: getSkillPointsAvailable(tree_id, progress),
    points_spent: getSkillPointsSpent(tree_id, progress),
    tier_count: getSkillTreeTierCount(tree_id),
    nodes,
    edges,
  };
}

/**
 * Where a skill's node centre sits in the tree's grid, as fractions of its
 * width and height (for drawing the branches between nodes).
 */
export function getSkillNodeCenter(
  skill: Pick<SkillDefinition, "tier" | "column">,
  column_count: number,
  tier_count: number,
): { x: number; y: number } {
  return {
    x: (skill.column + 0.5) / Math.max(1, column_count),
    y: (skill.tier - 0.5) / Math.max(1, tier_count),
  };
}
