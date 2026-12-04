// harvestBlock.ts
//
// Harvest the aimed-at ripe crop or full bee hive.

import { z } from "zod";
import { createHarvestBlockRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const harvestBlock: TSocketEventHandler<"harvestBlock"> = createWorldInputHandler({
  event: "harvestBlock",
  schema: createHarvestBlockRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "harvestBlock", request);
  },
});

export default harvestBlock;
