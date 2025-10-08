import { describe, expect, test } from "bun:test";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import LorahworldServerGameStateBuilder from "@/game-state";
import simulate from "./simulate";

describe("Simulate Game", () => {
  test("no error is thrown simulating the default game state", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState;
    let errorThrown: boolean = false;
    try {
      simulate(state);
    } catch (e: unknown) {
      errorThrown = true;
    }
    expect(errorThrown).toBeFalse();
  });

  test("simulating a tick increases server_time by one", () => {
    const state = LorahworldServerGameStateBuilder.defaultGameState;
    expect(state.server_time).toBeNumber();
    expect(state.server_time).toBe(0);
    const first = simulate(state);
    expect(first.server_time).toBe(1);
    const second = simulate(first);
    expect(second.server_time).toBe(2);
    const third = simulate(second);
    expect(third.server_time).toBe(3);
    const fourth = simulate(third);
    expect(fourth.server_time).toBe(4);
    const fifth = simulate(fourth);
    expect(fifth.server_time).toBe(5);
  });
});
