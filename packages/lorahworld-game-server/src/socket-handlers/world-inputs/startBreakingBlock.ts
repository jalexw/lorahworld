// startBreakingBlock.ts
//
// Start mining the aimed-at block; the game loop times the break.

import { z } from "zod";
import { createStartBreakingBlockRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const startBreakingBlock: TSocketEventHandler<"startBreakingBlock"> = createWorldInputHandler({
  event: "startBreakingBlock",
  schema: createStartBreakingBlockRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "startBreakingBlock", request);
  },
});

export default startBreakingBlock;
