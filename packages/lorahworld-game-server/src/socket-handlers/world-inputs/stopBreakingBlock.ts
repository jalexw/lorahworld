// stopBreakingBlock.ts
//
// Abandon the current break (progress forfeited).

import { z } from "zod";
import { createStopBreakingBlockRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const stopBreakingBlock: TSocketEventHandler<"stopBreakingBlock"> = createWorldInputHandler({
  event: "stopBreakingBlock",
  schema: createStopBreakingBlockRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "stopBreakingBlock", request);
  },
});

export default stopBreakingBlock;
