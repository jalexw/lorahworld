// craftItem.ts
//
// Craft a recipe from the crafting dialog (see @lorahworld/common/Crafting).

import { z } from "zod";
import { createCraftItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const craftItem: TSocketEventHandler<"craftItem"> = createWorldInputHandler({
  event: "craftItem",
  schema: createCraftItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "craftItem", request);
  },
});

export default craftItem;
