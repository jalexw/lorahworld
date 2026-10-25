// setGameMode.ts
//
// Admin command (the chat's `/gamemode`): put a player in a game mode —
// survival, or spectator. Target resolution and acknowledgement exactly
// like healPlayer; the response names the mode the player is now in and
// the one before.

import { z } from "zod";
import {
  createSetGameModeRequestSchema,
  type SetGameModeResponse,
} from "@lorahworld/common/SocketEvents";
import { gameModeIds } from "@lorahworld/common/GameModes";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readAdminPlayerCommandRequest } from "./admin-player-command-request";

const setGameMode: TSocketEventHandler<"setGameMode"> = createAdminCommandHandler({
  event: "setGameMode",
  readRequest: readAdminPlayerCommandRequest,
  schema: createSetGameModeRequestSchema(z),
  invalidRequestReason: `Invalid setGameMode request: expected a game mode (${gameModeIds.join(", ")}) and an optional character name or uid.`,
  notAdminReason: "Only admins can change game modes.",
  failureReason: "Failed to set the game mode.",
  run: (request, { context, uid }): Promise<SetGameModeResponse> =>
    context.adminPlayerCommands.setGameMode({
      socket_id: context.socket.id,
      admin_uid: uid,
      game_mode: request.game_mode,
      ...(request.target === undefined ? {} : { target: request.target }),
    }),
});

export default setGameMode;
