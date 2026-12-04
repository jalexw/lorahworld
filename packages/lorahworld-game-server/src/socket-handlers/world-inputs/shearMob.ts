// shearMob.ts
//
// Shear the aimed-at woolly animal with the held shears.

import { z } from "zod";
import { createShearMobRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const shearMob: TSocketEventHandler<"shearMob"> = createWorldInputHandler({
  event: "shearMob",
  schema: createShearMobRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "shearMob", request);
  },
});

export default shearMob;
