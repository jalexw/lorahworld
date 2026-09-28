// /xp — train a player's skill tree (admin), as if they had earned the
// experience: they hear it like any other progress, level-up toast
// included. An unknown tree lists every tree id.

import type { GrantSkillExperienceResponse } from "@lorahworld/common/SocketEvents";
import { GRANT_SKILL_EXPERIENCE_MAX_AMOUNT } from "@lorahworld/common/SocketEvents";
import {
  getSkillTreeDefinition,
  isSkillTreeId,
  skillTreeIds,
  type SkillTreeId,
} from "@lorahworld/common/SkillTrees";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";
import { parsePlayerTargetArgument } from "../arguments";

const XP_USAGE: string = "/xp <tree> <amount> [player]";

const xp: IChatCommandDefinition = {
  usage: XP_USAGE,
  description:
    "Grant skill experience to a tree (yours unless a player is named).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawTree, rawAmount, ...rest] = args;
    if (!rawTree || !rawAmount) {
      addSystemMessage(`Usage: ${XP_USAGE}`);
      return;
    }
    const id: string = rawTree.toLowerCase();
    if (!isSkillTreeId(id)) {
      addSystemMessage(
        `Unknown skill tree '${rawTree}'. Trees: ${skillTreeIds.join(", ")}`,
      );
      return;
    }
    const tree_id: SkillTreeId = id;
    const amount: number = /^\d+$/.test(rawAmount) ? Number(rawAmount) : NaN;
    if (!(amount >= 1 && amount <= GRANT_SKILL_EXPERIENCE_MAX_AMOUNT)) {
      addSystemMessage(
        `The amount must be a whole number between 1 and ${GRANT_SKILL_EXPERIENCE_MAX_AMOUNT}. Usage: ${XP_USAGE}`,
      );
      return;
    }
    const target: string | undefined = parsePlayerTargetArgument(rest);
    reportAcknowledgement<GrantSkillExperienceResponse>(
      connection.grantSkillExperience(
        { tree_id, amount, ...(target === undefined ? {} : { target }) },
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not grant the experience",
        failed: "Granting the experience failed",
        accepted: (response) => {
          const who: string =
            target === undefined ? "you" : response.target.character_name;
          const tree: string = getSkillTreeDefinition(
            response.tree_id,
          ).display_name;
          return `Granted ${who} ${amount} ${tree} experience — now level ${response.level} (${response.experience} experience).`;
        },
      },
    );
  },
};

export default xp;
