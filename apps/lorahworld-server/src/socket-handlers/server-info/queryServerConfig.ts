// queryServerConfig.ts
//
// Answer with the server's public (wire-safe) config.

import type { TSocketEventHandler } from "../SocketEventHandler";

const queryServerConfig: TSocketEventHandler<"queryServerConfig"> =
  ({ socket, config }) =>
  (): void => {
    socket.emit("serverConfig", {
      type: "serverConfig",
      server_timestamp: Date.now(),
      config,
    });
  };

export default queryServerConfig;
