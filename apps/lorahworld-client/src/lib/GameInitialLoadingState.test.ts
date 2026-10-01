import { describe, expect, test } from "bun:test";
import {
  canRenderGameLogic,
  DefaultInitialGameLoadingState,
  isGameReady,
  resetWorldSessionLoadingFlags,
  type GameInitialLoadingState,
} from "./GameInitialLoadingState";

const ALL_READY: GameInitialLoadingState = Object.fromEntries(
  Object.keys(DefaultInitialGameLoadingState).map((key) => [key, true]),
) as GameInitialLoadingState;

describe("game loading state", () => {
  test("the game is ready only once every item has loaded", () => {
    expect(isGameReady(DefaultInitialGameLoadingState)).toBeFalse();
    expect(isGameReady(ALL_READY)).toBeTrue();
    expect(isGameReady({ ...ALL_READY, terrain: false })).toBeFalse();
  });

  test("the game logic waits for the connection and the character controller", () => {
    expect(canRenderGameLogic(DefaultInitialGameLoadingState, true)).toBeFalse();
    expect(
      canRenderGameLogic(
        { ...DefaultInitialGameLoadingState, connection: true, characterController: true },
        true,
      ),
    ).toBeTrue();
    expect(canRenderGameLogic({ ...ALL_READY, connection: false }, true)).toBeFalse();
    expect(canRenderGameLogic({ ...ALL_READY, characterController: false }, true)).toBeFalse();
  });

  test("flags left over from a remounted page do not count without a controlled player", () => {
    // A world rejoin remounts the play page under the /game layout's flags,
    // all still set by the page before it; its new controller is created a
    // moment later
    expect(canRenderGameLogic(ALL_READY, false)).toBeFalse();
    expect(canRenderGameLogic(ALL_READY, true)).toBeTrue();
  });

  test("a new world session clears the spawn and terrain flags, never the join", () => {
    // A stale spawn or chunk from the world being left set them mid-remount
    const reset = resetWorldSessionLoadingFlags(ALL_READY);
    expect(reset).toEqual({ ...ALL_READY, spawn: false, terrain: false });
    expect(isGameReady(reset)).toBeFalse();
    expect(reset.join).toBeTrue();
  });

  test("resetting flags that are already clear hands back the same state", () => {
    const fresh: GameInitialLoadingState = {
      ...ALL_READY,
      spawn: false,
      terrain: false,
    };
    expect(resetWorldSessionLoadingFlags(fresh)).toBe(fresh);
  });
});
