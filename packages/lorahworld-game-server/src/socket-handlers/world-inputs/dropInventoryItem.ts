// dropInventoryItem.ts
//
// Throw items out of an inventory slot onto the ground.

import { z } from "zod";
import { createDropInventoryItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const dropInventoryItem: TSocketEventHandler<"dropInventoryItem"> = createWorldInputHandler({
  event: "dropInventoryItem",
  schema: createDropInventoryItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "dropInventoryItem", request);
  },
});

export default dropInventoryItem;
