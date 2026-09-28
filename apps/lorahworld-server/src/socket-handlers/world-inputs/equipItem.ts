// equipItem.ts
//
// Wear the wearable in one of the player's own inventory slots.

import { z } from "zod";
import { createEquipItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const equipItem: TSocketEventHandler<"equipItem"> = createWorldInputHandler({
  event: "equipItem",
  schema: createEquipItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.equipItem(socket_id, request);
  },
});

export default equipItem;
