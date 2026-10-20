// apply-skill-actions.ts
//
// Skill tree progress in the game state: experience earned (granted by
// each tree's source — an arrow or a spell wounding a mob, a sword strike,
// a life spell's healing, sprinting), and the skills dialog's two requests
// — spend a point, reset a tree. The rules are the pure functions of
// `@/SkillTrees`; this only reads and writes `state.player_skills` and logs
// `skillsUpdated` so the player is sent their new progress. A change of
// ranks can change the player's maximum health (the stamina tree), which
// is refreshed on the spot.

import type { SpendSkillPointRequest } from "@/SocketEvents/SpendSkillPointRequest";
import type { ResetSkillTreeRequest } from "@/SocketEvents/ResetSkillTreeRequest";
import { isSkillId } from "@/SkillTrees/SkillId";
import { isSkillTreeId, type SkillTreeId } from "@/SkillTrees/SkillTreeId";
import {
  getSkillTreeProgress,
  type PlayerSkills,
  type SkillTreeProgress,
} from "@/SkillTrees/SkillTreeProgress";
import { addSkillTreeExperience } from "@/SkillTrees/skill-experience";
import { resetSkillTreeRanks, spendSkillPoint } from "@/SkillTrees/skill-points";
import isValidUuid from "@/isValidUuid";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";
import { refreshPlayerMaxHealth } from "./player-vitals";

/**
 * What the skill steps need: the state, the config (for the vitals a rank
 * changes), and the combat log to report in.
 */
export type ISkillSimulationOpts = Pick<ICombatSimulationOpts, "state" | "log" | "config">;

function writeTreeProgress(
  opts: ISkillSimulationOpts,
  uid: string,
  tree_id: SkillTreeId,
  progress: SkillTreeProgress,
): void {
  const skills: PlayerSkills = opts.state.player_skills[uid] ?? {};
  opts.state.player_skills[uid] = { ...skills, [tree_id]: progress };
  refreshPlayerMaxHealth(opts.state, opts.config, uid);
  opts.log({ kind: "skillsUpdated", uid });
}

/**
 * Add experience to one of a player's trees (a hit's worth, see
 * `getMobHitExperience`; a heal's; a sprint's). Nothing happens for a player no longer in the
 * world (their progress already went to persistence) or for no experience.
 */
export function grantSkillExperience(
  opts: ISkillSimulationOpts,
  uid: string,
  tree_id: SkillTreeId,
  amount: number,
): void {
  const { state } = opts;
  if (!(amount > 0) || !state.users.includes(uid)) {
    return;
  }
  const skills: PlayerSkills = state.player_skills[uid] ?? {};
  state.player_skills[uid] = addSkillTreeExperience(skills, tree_id, amount);
  opts.log({ kind: "skillsUpdated", uid });
}

function validateRequestUid(uid: unknown, what: string): string {
  if (typeof uid !== "string" || !isValidUuid(uid)) {
    throw new TypeError(`Invalid user ID for ${what}!`);
  }
  return uid;
}

/**
 * The skills dialog's "learn": one of the tree's unspent points into the
 * skill, when the rules allow it (`checkSkillPointSpend` — a skill learned
 * from a grimoire only while the book is in the player's inventory);
 * ignored otherwise. Dead players may spend too — it is a menu, not an
 * action.
 */
export function resolveSpendSkillPoint(
  opts: ISkillSimulationOpts,
  request: SpendSkillPointRequest,
): void {
  if (request.type !== "spendSkillPoint") {
    throw new TypeError(
      "Invalid request instance for spending a skill point! type !== 'spendSkillPoint'",
    );
  }
  const uid: string = validateRequestUid(request.uid, "spending a skill point");
  if (!isSkillTreeId(request.tree_id) || !isSkillId(request.skill_id)) {
    throw new TypeError("Unknown skill tree or skill to spend a point on!");
  }
  if (!opts.state.users.includes(uid)) {
    return;
  }
  const progress: SkillTreeProgress = getSkillTreeProgress(
    opts.state.player_skills[uid],
    request.tree_id,
  );
  const slots = opts.state.player_inventories[uid]?.slots ?? [];
  const next = spendSkillPoint(request.tree_id, progress, request.skill_id, {
    hasItem: (item_type_id: ItemTypeId): boolean =>
      slots.some((item) => item?.item_type_id === item_type_id),
  });
  if (next) {
    writeTreeProgress(opts, uid, request.tree_id, next);
  }
}

/**
 * The skills dialog's "reset": every point spent in the tree back to spend
 * again, its experience kept. A tree with nothing spent is left alone.
 */
export function resolveResetSkillTree(
  opts: ISkillSimulationOpts,
  request: ResetSkillTreeRequest,
): void {
  if (request.type !== "resetSkillTree") {
    throw new TypeError(
      "Invalid request instance for resetting a skill tree! type !== 'resetSkillTree'",
    );
  }
  const uid: string = validateRequestUid(request.uid, "resetting a skill tree");
  if (!isSkillTreeId(request.tree_id)) {
    throw new TypeError("Unknown skill tree to reset!");
  }
  if (!opts.state.users.includes(uid)) {
    return;
  }
  const progress: SkillTreeProgress = getSkillTreeProgress(
    opts.state.player_skills[uid],
    request.tree_id,
  );
  if (Object.keys(progress.ranks).length === 0) {
    return;
  }
  writeTreeProgress(opts, uid, request.tree_id, resetSkillTreeRanks(progress));
}
