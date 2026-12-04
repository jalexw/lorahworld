// castFishingLine.ts
//
// Cast the held fishing rod's line at the aimed point on open water.

import { z } from "zod";
import { createCastFishingLineRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const castFishingLine: TSocketEventHandler<"castFishingLine"> = createWorldInputHandler({
  event: "castFishingLine",
  schema: createCastFishingLineRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "castFishingLine", request);
  },
});

export default castFishingLine;
