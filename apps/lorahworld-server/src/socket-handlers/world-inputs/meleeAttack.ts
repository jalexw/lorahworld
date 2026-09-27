// meleeAttack.ts
//
// Swing the held item at whatever is in reach (resolved by the game loop).

import { z } from "zod";
import { createMeleeAttackRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const meleeAttack: TSocketEventHandler<"meleeAttack"> = createWorldInputHandler({
  event: "meleeAttack",
  schema: createMeleeAttackRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.meleeAttack(socket_id, request);
  },
});

export default meleeAttack;
