import { describe, expect, test } from "bun:test";
import isValidGameState from "./is-valid-game-state";
import DefaultGameState from "./DefaultGameState";

describe("Default Game State", (): void => {
  test("default state is considered valid", (): void => {
    expect(isValidGameState(DefaultGameState)).toBeTrue();
  });
});
