// suicide.ts
//
// Kill the player's own character (the chat's /suicide); the uid is stamped from the socket, so it can never be anyone else's.

import { z } from "zod";
import { createSuicideRequestSchema } from "@lorahworld/common/SocketEvents";
import { createWorldInputHandler } from "../world-input";
import type { TSocketEventHandler } from "../SocketEventHandler";

const suicide: TSocketEventHandler<"suicide"> = createWorldInputHandler({
  event: "suicide",
  schema: createSuicideRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "suicide", request);
  },
});

export default suicide;
