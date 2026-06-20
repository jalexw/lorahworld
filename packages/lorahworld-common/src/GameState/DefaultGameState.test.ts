import { describe, expect, test } from "bun:test";
import isValidGameState from "./is-valid-game-state";
import createDefaultGameState from "./createDefaultGameState";

describe("Default Game State", (): void => {
  test("default state is considered valid", (): void => {
    expect(isValidGameState(createDefaultGameState("default-world-name"))).toBeTrue();
    expect(isValidGameState(createDefaultGameState("my-lorahworld"))).toBeTrue();
  });
});
