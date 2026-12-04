// sleepInBed.ts
//
// Make the aimed-at bed the player's spawn point in this world.

import { z } from "zod";
import { createSleepInBedRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const sleepInBed: TSocketEventHandler<"sleepInBed"> = createWorldInputHandler({
  event: "sleepInBed",
  schema: createSleepInBedRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "sleepInBed", request);
  },
});

export default sleepInBed;
