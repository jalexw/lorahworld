import { describe, expect, test } from "bun:test";
import {
  canRenderGameLogic,
  DefaultInitialGameLoadingState,
  gameLoadingProgress,
  isGameReady,
  isWorldLoaded,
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
    expect(isGameReady({ ...ALL_READY, worldView: false })).toBeFalse();
  });

  test("the game view mounts once everything but its own first view has loaded", () => {
    // The loading screen stays over the mounted view until it has drawn the world
    expect(isWorldLoaded(DefaultInitialGameLoadingState)).toBeFalse();
    expect(isWorldLoaded({ ...ALL_READY, worldView: false })).toBeTrue();
    expect(isWorldLoaded(ALL_READY)).toBeTrue();
    expect(isWorldLoaded({ ...ALL_READY, terrain: false })).toBeFalse();
  });

  test("progress counts the loaded items toward the full list", () => {
    const total: number = Object.keys(DefaultInitialGameLoadingState).length;
    expect(gameLoadingProgress(DefaultInitialGameLoadingState)).toEqual({
      completed: 0,
      total,
      fraction: 0,
    });
    expect(gameLoadingProgress(ALL_READY)).toEqual({ completed: total, total, fraction: 1 });
    const halfway = gameLoadingProgress({
      ...DefaultInitialGameLoadingState,
      connectionSettings: true,
      connection: true,
    });
    expect(halfway.completed).toBe(2);
    expect(halfway.fraction).toBeCloseTo(2 / total, 10);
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

  test("a new world session clears the spawn, terrain and world view flags, never the join", () => {
    // A stale spawn or chunk from the world being left set them mid-remount
    const reset = resetWorldSessionLoadingFlags(ALL_READY);
    expect(reset).toEqual({ ...ALL_READY, spawn: false, terrain: false, worldView: false });
    expect(isGameReady(reset)).toBeFalse();
    expect(reset.join).toBeTrue();
  });

  test("resetting flags that are already clear hands back the same state", () => {
    const fresh: GameInitialLoadingState = {
      ...ALL_READY,
      spawn: false,
      terrain: false,
      worldView: false,
    };
    expect(resetWorldSessionLoadingFlags(fresh)).toBe(fresh);
  });
});
