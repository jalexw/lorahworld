// useBed.ts
//
// Make the aimed-at bed the player's spawn point in this world.

import { z } from "zod";
import { createUseBedRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const useBed: TSocketEventHandler<"useBed"> = createWorldInputHandler({
  event: "useBed",
  schema: createUseBedRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.useBed(socket_id, request);
  },
});

export default useBed;
