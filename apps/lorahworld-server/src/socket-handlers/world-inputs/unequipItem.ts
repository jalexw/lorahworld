// unequipItem.ts
//
// Take a worn item off into the player's inventory.

import { z } from "zod";
import { createUnequipItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const unequipItem: TSocketEventHandler<"unequipItem"> = createWorldInputHandler({
  event: "unequipItem",
  schema: createUnequipItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.unequipItem(socket_id, request);
  },
});

export default unequipItem;
