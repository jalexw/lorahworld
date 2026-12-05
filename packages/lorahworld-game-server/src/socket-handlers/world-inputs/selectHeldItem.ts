// selectHeldItem.ts
//
// Hold another hotbar slot: the world sees what the player's own inventory
// has in it.

import { z } from "zod";
import { createSelectHeldItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const selectHeldItem: TSocketEventHandler<"selectHeldItem"> = createWorldInputHandler({
  event: "selectHeldItem",
  schema: createSelectHeldItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "selectHeldItem", request);
  },
});

export default selectHeldItem;
