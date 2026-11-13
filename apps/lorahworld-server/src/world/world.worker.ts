// world.worker.ts
//
// The worker thread a world runs on: one per live world, spawned by the
// world runtime (world-runtime.ts). All of it is the game server package's
// world worker, answering the main thread's messages on this thread's
// global scope and logging to the server's log.

import { setGameServerLogger } from "@lorahworld/game-server/utils/logger";
import { startWorldWorker } from "@lorahworld/game-server/world/world-worker";
import LOGGER from "@/utils/logger";

setGameServerLogger(LOGGER);

startWorldWorker({
  postMessage: (message, transfer): void => {
    postMessage(message, transfer ?? []);
  },
  addEventListener: (type, listener): void => {
    addEventListener(type, (event: MessageEvent): void => listener({ data: event.data }));
  },
});
