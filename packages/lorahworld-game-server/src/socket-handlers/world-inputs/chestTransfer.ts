// chestTransfer.ts
//
// Move items between a chest and the player's inventory (the chest dialog).

import { z } from "zod";
import { createChestTransferRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const chestTransfer: TSocketEventHandler<"chestTransfer"> = createWorldInputHandler({
  event: "chestTransfer",
  schema: createChestTransferRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "chestTransfer", request);
  },
});

export default chestTransfer;
