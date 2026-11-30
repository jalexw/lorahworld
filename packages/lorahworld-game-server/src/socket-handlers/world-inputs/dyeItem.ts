// dyeItem.ts
//
// Lay a dye from the inventory on a garment, carried or worn.

import { z } from "zod";
import { createDyeItemRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const dyeItem: TSocketEventHandler<"dyeItem"> = createWorldInputHandler({
  event: "dyeItem",
  schema: createDyeItemRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.dyeItem(socket_id, request);
  },
});

export default dyeItem;
