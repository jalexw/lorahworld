import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import simulate from "./simulate";
import ServerConfigLoader from "@/utils/config";

const config = ServerConfigLoader.load();

describe("Simulate Game", () => {
  test("no error is thrown simulating the default game state", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState;
    let errorThrown: boolean = false;
    let newState: ILorahworldServerGameState;
    try {
      newState = simulate(state, config);
      expect(isValidGameState(newState)).toBeTruthy();
    } catch (e: unknown) {
      errorThrown = true;
    }
    expect(errorThrown).toBeFalse();
  });

  test("simulating a tick increases server_time by one", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState;

    expect(state.server_time).toBeNumber();
    expect(state.server_time).toBe(0);
    const first: ILorahworldServerGameState = simulate(state, config);
    expect(first.server_time).toBe(1);
    expect(isValidGameState(first)).toBeTrue();
    const second: ILorahworldServerGameState = simulate(first, config);
    expect(second.server_time).toBe(2);
    expect(isValidGameState(second)).toBeTrue();
    const third: ILorahworldServerGameState = simulate(second, config);
    expect(third.server_time).toBe(3);
    expect(isValidGameState(third)).toBeTrue();
    const fourth: ILorahworldServerGameState = simulate(third, config);
    expect(fourth.server_time).toBe(4);
    expect(isValidGameState(fourth)).toBeTrue();
    const fifth: ILorahworldServerGameState = simulate(fourth, config);
    expect(fifth.server_time).toBe(5);
    expect(isValidGameState(fifth)).toBeTrue();
  });
});
