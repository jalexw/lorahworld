// world.worker.ts
//
// Runs a single world's authoritative game loop on its own thread. The main
// thread spawns one of these per live world, sends an `init` message to start
// it, forwards client inputs as `input` messages, and asks it to `shutdown`
// when the world empties out. The loop never touches Socket.IO or the database:
// outbound game events and freshly generated terrain chunks are posted back to
// the main thread, which relays events to the world's room and persists chunks.

import { GameLoop } from "@/game-loop";
import type { IGameTickHooks } from "@/game-loop";
import type { ISetupGameLoopEventListeners } from "@/game-loop";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import LOGGER from "@/utils/logger";
import debugLogGameState from "@/utils/debug-log-game-state";
import PostMessageGameTickStateBroadcaster from "./PostMessageGameTickStateBroadcaster";
import type {
  IWorldInitMessage,
  TMainToWorkerMessage,
  TWorldInputMessage,
} from "./world-messages";

// Captured from GameLoop's setupListeners callback when the loop is built.
let listeners: ISetupGameLoopEventListeners | null = null;
let gameLoop: GameLoop | null = null;

function buildHooks(config: LorahworldServerConfig): IGameTickHooks {
  const debug: boolean = config.debug;
  return {
    onStartTick: (state: ILorahworldServerGameState): void => {
      const server_time: number = state.server_time;
      if (debug && server_time % config.ticks_per_game_day === 0) {
        if (server_time === 0) {
          LOGGER.verbose(
            `[${config.world_id}] Start of game history! Game Tick = 0`,
          );
        }
        const fullDaysPassed: number = server_time / config.ticks_per_game_day;
        if (fullDaysPassed > 0) {
          LOGGER.verbose(`[${config.world_id}] ${fullDaysPassed} days have passed!`);
        }
        LOGGER.verbose(`[${config.world_id}] Start of day ${fullDaysPassed}`);
      }
    },
    onFinishTick: (state: ILorahworldServerGameState): void => {
      if (debug && state.server_time % 250 === 0) {
        debugLogGameState(state, "tick_end");
      }
    },
    onChunkTerrainGenerated: (chunk, terrains): void => {
      if (debug) {
        LOGGER.verbose(
          `[${config.world_id}] Generated terrain for chunk '${chunk.chunk_id}' (${terrains.length} definitions); requesting persistence...`,
        );
      }
      postMessage({
        type: "persistChunk",
        chunk: {
          chunk_x: chunk.x,
          chunk_y: chunk.y,
          chunk_size: chunk.chunk_size,
        },
        terrains,
      });
    },
  };
}

function handleInit(msg: IWorldInitMessage): void {
  if (gameLoop) {
    LOGGER.warn(
      `World worker for '${msg.config.world_id}' received a duplicate init message; ignoring.`,
    );
    return;
  }

  const config: LorahworldServerConfig = msg.config;
  LOGGER.verbose(`Starting game loop for world '${config.world_id}' in worker thread.`);

  gameLoop = new GameLoop({
    config,
    hooks: buildHooks(config),
    broadcaster: new PostMessageGameTickStateBroadcaster(),
    // The loop calls this synchronously in its constructor, so `listeners` is
    // populated before any input message is processed.
    setupListeners: (l: ISetupGameLoopEventListeners): void => {
      listeners = l;
    },
    logger: LOGGER,
    onStopped: (): void => {
      postMessage({ type: "stopped" });
    },
  });

  // Start the world from the terrain loaded out of Postgres on the main thread.
  const state: ILorahworldServerGameState = {
    ...structuredClone(LorahworldServerGameStateBuilder.defaultGameState),
    terrain: msg.terrain,
  };
  gameLoop.start(state);
}

function handleInput(msg: TWorldInputMessage): void {
  if (!listeners) {
    LOGGER.warn("World worker received an input before init; dropping it.");
    return;
  }
  switch (msg.kind) {
    case "join":
      listeners.addToJoinQueue(msg.req);
      return;
    case "move":
      listeners.setLastPlayerInputs(msg.input);
      return;
    case "leave":
      listeners.kickPlayer(msg.username);
      return;
    case "queryTerrain":
      listeners.queryTerrain(msg.query);
      return;
  }
}

function handleShutdown(): void {
  if (gameLoop) {
    // The loop bails before its next tick and fires onStopped(), which posts
    // the "stopped" ack back to the main thread.
    gameLoop.stop();
  } else {
    postMessage({ type: "stopped" });
  }
}

addEventListener("message", (event: MessageEvent): void => {
  const msg = event.data as TMainToWorkerMessage;
  switch (msg.type) {
    case "init":
      handleInit(msg);
      return;
    case "input":
      handleInput(msg);
      return;
    case "shutdown":
      handleShutdown();
      return;
  }
});
