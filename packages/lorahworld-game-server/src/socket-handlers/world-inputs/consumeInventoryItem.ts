// consumeInventoryItem.ts
//
// Eat one food item out of an inventory slot.

import { z } from "zod";
import { createConsumeInventoryItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const consumeInventoryItem: TSocketEventHandler<"consumeInventoryItem"> = createWorldInputHandler({
  event: "consumeInventoryItem",
  schema: createConsumeInventoryItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "consumeInventoryItem", request);
  },
});

export default consumeInventoryItem;
