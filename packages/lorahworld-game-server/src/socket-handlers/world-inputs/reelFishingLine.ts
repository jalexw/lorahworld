// reelFishingLine.ts
//
// Reel the player's fishing line in, landing whatever is biting.

import { z } from "zod";
import { createReelFishingLineRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const reelFishingLine: TSocketEventHandler<"reelFishingLine"> = createWorldInputHandler({
  event: "reelFishingLine",
  schema: createReelFishingLineRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "reelFishingLine", request);
  },
});

export default reelFishingLine;
