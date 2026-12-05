// resetSkillTree.ts
//
// Take back every point spent in a skill tree (the skills dialog's reset).

import { z } from "zod";
import { createResetSkillTreeRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const resetSkillTree: TSocketEventHandler<"resetSkillTree"> = createWorldInputHandler({
  event: "resetSkillTree",
  schema: createResetSkillTreeRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "resetSkillTree", request);
  },
});

export default resetSkillTree;
