// setGodMode.ts
//
// Admin command (the chat's `/god`): make a player invulnerable, or mortal
// again — `enabled` sets it, omitted toggles. Target resolution and
// acknowledgement exactly like healPlayer; the response says whether the
// player is now in god mode.

import { z } from "zod";
import {
  createSetGodModeRequestSchema,
  type SetGodModeResponse,
} from "@lorahworld/common/SocketEvents";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const setGodMode: TSocketEventHandler<"setGodMode"> = createAdminCommandHandler({
  event: "setGodMode",
  readRequest: readAdminPlayerCommandRequest,
  schema: createSetGodModeRequestSchema(z),
  invalidRequestReason:
    "Invalid setGodMode request: expected an optional on/off and an optional character name or uid.",
  notAdminReason: "Only admins can use god mode.",
  failureReason: "Failed to set god mode.",
  run: (request, { context, uid }): Promise<SetGodModeResponse> =>
    context.adminPlayerCommands.setGodMode({
      socket_id: context.socket.id,
      admin_uid: uid,
      ...(request.target === undefined ? {} : { target: request.target }),
      ...(request.enabled === undefined ? {} : { enabled: request.enabled }),
    }),
});

export default setGodMode;
