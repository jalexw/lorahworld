// setItemAbility.ts
//
// Bind a learned ability to a weapon in the player's inventory, or clear
// one of its ability slots (the inventory menu's abilities panel).

import { z } from "zod";
import { createSetItemAbilityRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const setItemAbility: TSocketEventHandler<"setItemAbility"> = createWorldInputHandler({
  event: "setItemAbility",
  schema: createSetItemAbilityRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "setItemAbility", request);
  },
});

export default setItemAbility;
