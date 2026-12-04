// releaseBow.ts
//
// Let go of the bow being drawn: loose an arrow along the aim, or lower it.

import { z } from "zod";
import { createReleaseBowRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const releaseBow: TSocketEventHandler<"releaseBow"> = createWorldInputHandler({
  event: "releaseBow",
  schema: createReleaseBowRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "releaseBow", request);
  },
});

export default releaseBow;
