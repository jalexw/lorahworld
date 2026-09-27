// queryServerPlayerList.ts
//
// Answer with everyone connected to the server (the lobby's player list).

import type { AnnounceServerPlayerListEvent } from "@lorahworld/common/SocketEvents";
import { error } from "@/utils/logger";
import describeError from "@/utils/describeError";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { buildServerPlayerList } from "./buildServerPlayerList";

const queryServerPlayerList: TSocketEventHandler<"queryServerPlayerList"> =
  ({ socket, server, worlds, admins }) =>
  (): void => {
    buildServerPlayerList(server, worlds, admins)
      .then((playerList: AnnounceServerPlayerListEvent): void => {
        socket.emit("serverPlayerList", playerList);
      })
      .catch((e: unknown): void => {
        error(`Error handling queryServerPlayerList: ${describeError(e)}`);
      });
  };

export default queryServerPlayerList;
