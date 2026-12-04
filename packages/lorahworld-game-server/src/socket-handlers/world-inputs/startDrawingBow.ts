// startDrawingBow.ts
//
// Start drawing the bow in an inventory slot (the draw is timed by the server).

import { z } from "zod";
import { createStartDrawingBowRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const startDrawingBow: TSocketEventHandler<"startDrawingBow"> = createWorldInputHandler({
  event: "startDrawingBow",
  schema: createStartDrawingBowRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "startDrawingBow", request);
  },
});

export default startDrawingBow;
