// spendSkillPoint.ts
//
// Spend one of a skill tree's points on one of its skills (the skills dialog).

import { z } from "zod";
import { createSpendSkillPointRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const spendSkillPoint: TSocketEventHandler<"spendSkillPoint"> = createWorldInputHandler({
  event: "spendSkillPoint",
  schema: createSpendSkillPointRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "spendSkillPoint", request);
  },
});

export default spendSkillPoint;
