// castSpell.ts
//
// Cast a spell (mana, cooldown and aim are checked by the game loop).

import { z } from "zod";
import { createCastSpellRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const castSpell: TSocketEventHandler<"castSpell"> = createWorldInputHandler({
  event: "castSpell",
  schema: createCastSpellRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.castSpell(socket_id, request);
  },
});

export default castSpell;
