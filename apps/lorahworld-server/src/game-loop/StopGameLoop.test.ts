import { describe, expect, test } from "bun:test";
import { scheduleNextTick } from "./schedule-next-tick";
import ServerConfigLoader from "@/utils/config";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { IGameTickStateBroadcaster } from "./IGameTickStateBroadcaster";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const noopLogger: ILogger = {
  log: () => {},
  warn: () => {},
  error: () => {},
  verbose: () => {},
};

const noopBroadcaster: IGameTickStateBroadcaster = createNoOpGameTickStateBroadcaster();

describe("game loop stop signal", () => {
  test("scheduleNextTick stops ticking and fires onStopped once shouldStop is true", async () => {
    const server_config = { ...ServerConfigLoader.load(), tickrate: 500 };
    let calls = 0;
    let stop = false;
    let stoppedCount = 0;
    let stoppedOnTick: number | undefined = undefined;

    const initialState: ILorahworldServerGameState = {
      ...structuredClone(LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID)),
      server_tick: 0,
    };

    scheduleNextTick({
      server_config,
      broadcaster: noopBroadcaster,
      lastTickProcessingTime: 0,
      state: initialState,
      world_id: DEFAULT_WORLD_ID,
      getWorldTimeEpochMs: () => Date.now(),
      logger: noopLogger,
      getInputs: () => [],
      getTerrainQueries: () => [],
      process_tick: (opts) => {
        calls++;
        return {
          state: { ...opts.state, server_tick: opts.state.server_tick + 1 },
          processing_duration: 0,
          stop: false,
        };
      },
      shouldStop: () => stop,
      onStopped: (state) => {
        stoppedCount++;
        stoppedOnTick = state.server_tick;
      },
    });

    await delay(25);
    const callsBeforeStop = calls;
    expect(callsBeforeStop).toBeGreaterThan(0);

    // No await between reading the count and setting the flag, so no tick can
    // sneak in: the next scheduled tick will bail before processing.
    stop = true;
    await delay(25);

    expect(calls).toBe(callsBeforeStop);
    expect(stoppedCount).toBe(1);
    // The loop hands over the state it stopped on (the last tick's output)
    expect(stoppedOnTick as number | undefined).toBe(callsBeforeStop);
  });
});
