// plantSeed.ts
//
// Sow seeds on the aimed-at tilled soil.

import { z } from "zod";
import { createPlantSeedRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const plantSeed: TSocketEventHandler<"plantSeed"> = createWorldInputHandler({
  event: "plantSeed",
  schema: createPlantSeedRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "plantSeed", request);
  },
});

export default plantSeed;
