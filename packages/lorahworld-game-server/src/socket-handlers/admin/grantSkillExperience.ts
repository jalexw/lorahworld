// grantSkillExperience.ts
//
// Admin command (the chat's `/xp`): add experience to one of a player's
// skill trees. Target resolution and acknowledgement exactly like
// healPlayer; the response reports the tree's experience and level after
// the grant.

import { z } from "zod";
import {
  createGrantSkillExperienceRequestSchema,
  type GrantSkillExperienceResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const grantSkillExperience: TSocketEventHandler<"grantSkillExperience"> =
  createAdminCommandHandler({
    event: "grantSkillExperience",
    readRequest: readAdminPlayerCommandRequest,
    schema: createGrantSkillExperienceRequestSchema(z),
    invalidRequestReason:
      "Invalid grantSkillExperience request: expected a known skill tree, a positive whole amount of experience, and an optional character name or uid.",
    notAdminReason: "Only admins can grant skill experience.",
    failureReason: "Failed to grant the skill experience.",
    run: (request, { context, uid }): Promise<GrantSkillExperienceResponse> =>
      context.adminPlayerCommands.grantSkillExperience({
        socket_id: context.socket.id,
        admin_uid: uid,
        tree_id: request.tree_id,
        amount: request.amount,
        ...(request.target === undefined ? {} : { target: request.target }),
      }),
  });

export default grantSkillExperience;
