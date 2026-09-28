// apply-admin-grant-skill-experience.ts
//
// The admin `/xp` command (see ../admin-player-commands.ts): experience
// added to one of a player's skill trees as if they had earned it, through
// the same `grantSkillExperience` an arrow's hit uses — so the player hears
// a `skillsUpdated` (and sees a level-up toast) exactly as in play.

import { getSkillTreeLevel } from "@/SkillTrees/skill-levels";
import { getSkillTreeProgress } from "@/SkillTrees/SkillTreeProgress";
import { isSkillTreeId } from "@/SkillTrees/SkillTreeId";
import isValidUuid from "@/isValidUuid";
import type {
  IGrantSkillExperienceCommand,
  TAdminPlayerCommandResult,
} from "../admin-player-commands";
import {
  grantSkillExperience,
  type ISkillSimulationOpts,
} from "./apply-skill-actions";

/**
 * Train a player's tree. Works on dead and not-yet-spawned players too —
 * skill progress is the character's, not their body's.
 */
export function resolveGrantSkillExperience(
  opts: ISkillSimulationOpts,
  command: IGrantSkillExperienceCommand,
): TAdminPlayerCommandResult {
  if (command.type !== "grantSkillExperience") {
    throw new TypeError(
      "Invalid command instance for granting skill experience! type !== 'grantSkillExperience'",
    );
  }
  if (!isValidUuid(command.uid)) {
    throw new TypeError("Invalid user ID for granting skill experience!");
  }
  if (!isSkillTreeId(command.tree_id)) {
    throw new TypeError("Unknown skill tree for granting skill experience!");
  }
  if (!Number.isFinite(command.amount) || command.amount <= 0) {
    throw new TypeError("Expected a positive amount of skill experience!");
  }
  const { request_id, uid, tree_id } = command;
  if (!opts.state.users.includes(uid)) {
    return { request_id, ok: false, code: "not_in_world" };
  }
  grantSkillExperience(opts, uid, tree_id, command.amount);
  const { experience } = getSkillTreeProgress(
    opts.state.player_skills[uid],
    tree_id,
  );
  return {
    request_id,
    ok: true,
    type: "grantSkillExperience",
    uid,
    tree_id,
    experience,
    level: getSkillTreeLevel(tree_id, experience),
  };
}
