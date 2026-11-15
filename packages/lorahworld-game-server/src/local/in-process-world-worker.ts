// in-process-world-worker.ts
//
// A world "worker" that is not a thread: the world's game loop
// (world/world-worker.ts) runs on its host's own thread, at the far end of
// a MessageChannel. The channel gives the host exactly what a worker thread
// would — messages are structured-cloned and delivered as tasks of their
// own — so the world manager and the world cannot share (and corrupt) each
// other's objects, and neither can tell it from the dedicated server's
// thread per world.
//
// It is how a game played offline runs its worlds: the whole server already
// sits in one Web Worker of the page, and one player's worlds do not need a
// thread each.

import type { IWorldWorker } from "@/world/world-runtime";
import type {
  TMainToWorkerMessage,
  TWorkerToMainMessage,
} from "@/world/world-messages";
import { startWorldWorker, type IRunningWorldWorker } from "@/world/world-worker";

export function createInProcessWorldWorker(): IWorldWorker {
  const { port1: hostPort, port2: worldPort } = new MessageChannel();

  const running: IRunningWorldWorker = startWorldWorker(
    {
      postMessage: (message: TWorkerToMainMessage, transfer?: ArrayBuffer[]): void => {
        worldPort.postMessage(message, transfer ?? []);
      },
      addEventListener: (_type, listener): void => {
        worldPort.addEventListener("message", (event: Event): void => {
          listener({ data: (event as MessageEvent).data });
        });
      },
    },
    { sharesThread: true },
  );
  worldPort.start();

  return {
    postMessage: (message: TMainToWorkerMessage): void => {
      hostPort.postMessage(message);
    },
    terminate: (): void => {
      // What ending a thread does: the loop stops where it is, and nothing
      // more is delivered either way
      running.dispose();
      hostPort.close();
      worldPort.close();
    },
    addEventListener: (_type, listener): void => {
      hostPort.addEventListener("message", (event: Event): void => {
        listener({ data: (event as MessageEvent).data as TWorkerToMainMessage });
      });
      hostPort.start();
    },
  };
}

export default createInProcessWorldWorker;
