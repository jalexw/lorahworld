// tillSoil.ts
//
// Till the aimed-at ground with a hoe (see @lorahworld/common/Farming).

import { z } from "zod";
import { createTillSoilRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const tillSoil: TSocketEventHandler<"tillSoil"> = createWorldInputHandler({
  event: "tillSoil",
  schema: createTillSoilRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "tillSoil", request);
  },
});

export default tillSoil;
