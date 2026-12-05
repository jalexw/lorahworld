// talkToNpc.ts
//
// Talk to an NPC within earshot (see @lorahworld/common/Npcs).

import { z } from "zod";
import { createTalkToNpcRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const talkToNpc: TSocketEventHandler<"talkToNpc"> = createWorldInputHandler({
  event: "talkToNpc",
  schema: createTalkToNpcRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "talkToNpc", request);
  },
});

export default talkToNpc;
