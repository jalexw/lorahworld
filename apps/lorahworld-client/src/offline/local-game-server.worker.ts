// local-game-server.worker.ts
//
// The Web Worker a game played offline runs its game server in: all of it
// is `@lorahworld/game-server`'s local server — the same game loop, world
// manager and socket handlers the dedicated server runs, over in-memory
// storage — answering the page's socket (see `connect-local-game-server.ts`)
// on this worker's global scope.

import { serveLocalGameServer } from "@lorahworld/game-server/local/local-game-server-worker";

serveLocalGameServer({
  postMessage: (message): void => {
    postMessage(message);
  },
  addEventListener: (type, listener): void => {
    addEventListener(type, (event: MessageEvent): void => listener({ data: event.data }));
  },
});
