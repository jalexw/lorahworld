import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "@/game-state";
import simulate from "./simulate";
import ServerConfigLoader from "@/utils/config";

const config = ServerConfigLoader.load();

describe("Simulate Game", () => {
  test("no error is thrown simulating the default game state", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState;
    let errorThrown: boolean = false;
    try {
      simulate(state, config);
    } catch (e: unknown) {
      errorThrown = true;
    }
    expect(errorThrown).toBeFalse();
  });

  test("simulating a tick increases server_time by one", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState;

    expect(state.server_time).toBeNumber();
    expect(state.server_time).toBe(0);
    const first = simulate(state, config);
    expect(first.server_time).toBe(1);
    const second = simulate(first, config);
    expect(second.server_time).toBe(2);
    const third = simulate(second, config);
    expect(third.server_time).toBe(3);
    const fourth = simulate(third, config);
    expect(fourth.server_time).toBe(4);
    const fifth = simulate(fourth, config);
    expect(fifth.server_time).toBe(5);
  });
});
