// playEmote.ts
//
// Act out an emote (the emote menu, the chat's /emote); the uid is stamped
// from the socket, so a player only ever emotes as themselves. Whether it
// happens (alive, seen, past the cooldown) is the world's call.

import { z } from "zod";
import { createPlayEmoteRequestSchema } from "@lorahworld/common/SocketEvents";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { createWorldInputHandler } from "../world-input";

const playEmote: TSocketEventHandler<"playEmote"> = createWorldInputHandler({
  event: "playEmote",
  schema: createPlayEmoteRequestSchema(z),
  forward: (worlds, socket_id, request): void => {
    worlds.forwardInput(socket_id, "playEmote", request);
  },
});

export default playEmote;
