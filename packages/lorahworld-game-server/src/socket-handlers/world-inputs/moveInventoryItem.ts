// moveInventoryItem.ts
//
// Reorder the player's own inventory slots (the inventory menu).

import { z } from "zod";
import { createMoveInventoryItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const moveInventoryItem: TSocketEventHandler<"moveInventoryItem"> = createWorldInputHandler({
  event: "moveInventoryItem",
  schema: createMoveInventoryItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "moveInventoryItem", request);
  },
});

export default moveInventoryItem;
