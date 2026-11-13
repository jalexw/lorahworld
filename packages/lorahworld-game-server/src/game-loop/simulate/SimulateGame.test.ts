import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import simulate from "./simulate";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";

const config = ServerConfigLoader.load();

const logger: ILogger = {
  log: console.log,
  verbose: console.log,
  warn: console.warn,
  error: console.error
};

describe("Simulate Game", () => {
  test("no error is thrown simulating the default game state", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID);
    let errorThrown: boolean = false;
    let newState: ILorahworldServerGameState;
    try {
      newState = simulate(state, config, logger);
      expect(isValidGameState(newState)).toBeTruthy();
    } catch (e: unknown) {
      errorThrown = true;
    }
    expect(errorThrown).toBeFalse();
  });

  test("simulating a tick increases server_time by one", () => {
    const state: ILorahworldServerGameState = LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID);

    expect(state.server_tick).toBeNumber();
    expect(state.server_tick).toBe(0);
    const first: ILorahworldServerGameState = simulate(state, config, logger);
    expect(first.server_tick).toBe(1);
    expect(isValidGameState(first)).toBeTrue();
    const second: ILorahworldServerGameState = simulate(first, config, logger);
    expect(second.server_tick).toBe(2);
    expect(isValidGameState(second)).toBeTrue();
    const third: ILorahworldServerGameState = simulate(second, config, logger);
    expect(third.server_tick).toBe(3);
    expect(isValidGameState(third)).toBeTrue();
    const fourth: ILorahworldServerGameState = simulate(third, config, logger);
    expect(fourth.server_tick).toBe(4);
    expect(isValidGameState(fourth)).toBeTrue();
    const fifth: ILorahworldServerGameState = simulate(fourth, config, logger);
    expect(fifth.server_tick).toBe(5);
    expect(isValidGameState(fifth)).toBeTrue();
  });
});
