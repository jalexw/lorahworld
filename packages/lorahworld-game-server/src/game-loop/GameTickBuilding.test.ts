import { describe, expect, test } from "bun:test";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { TGameTickInput } from "./TGameTickInput";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: console.error,
};

function tick(
  state: ILorahworldServerGameState,
  inputs: readonly TGameTickInput[] = [],
): { state: ILorahworldServerGameState; timeSyncs: WorldTimeSyncEvent[] } {
  const timeSyncs: WorldTimeSyncEvent[] = [];
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      timeSync: (e) => timeSyncs.push(e),
    }),
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return { state: result.state, timeSyncs };
}

describe("Game tick building setting", () => {
  test("timeSync announces whether players may build", () => {
    expect(tick(createDefaultGameState(DEFAULT_WORLD_ID)).timeSyncs[0]!.building).toBe("enabled");
    expect(
      tick(createDefaultGameState(DEFAULT_WORLD_ID, { building: "disabled" })).timeSyncs[0]!.building,
    ).toBe("disabled");
  });

  test("an admin setBuilding input switches it that same tick", () => {
    const { state, timeSyncs } = tick(createDefaultGameState(DEFAULT_WORLD_ID), [
      { type: "setBuilding", building: "disabled" },
    ]);
    expect(state.building).toBe("disabled");
    expect(timeSyncs[0]!.building).toBe("disabled");
  });
});
