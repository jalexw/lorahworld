// playerLeave.ts
//
// Leave the current world and return to the lobby; the socket stays
// connected.

import { log } from "@/utils/logger";
import type { TSocketEventHandler } from "../SocketEventHandler";

const playerLeave: TSocketEventHandler<"playerLeave"> =
  ({ socket, worlds }) =>
  (): void => {
    log(`Socket '${socket.id}' requested to leave the game.`);
    worlds.leave(socket);
  };

export default playerLeave;
