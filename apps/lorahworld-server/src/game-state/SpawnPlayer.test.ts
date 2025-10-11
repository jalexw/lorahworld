import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";

function expectIsTruthyObject(val: unknown): val is NonNullable<object> {
  expect(val).toBeObject();
  if (typeof val === "object" && !val) {
    return true;
  }
  return false;
}

describe("Spawn Player", () => {
  test("spawning a player increases length of users field by 1", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder();
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    expect(beforeChangesState.users).toBeArrayOfSize(0);
    builder.spawnPlayer({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "jalexw",
    });
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(afterChangesState)).toBeTrue();
    expectIsTruthyObject(afterChangesState);
    expect(afterChangesState.users).toBeArrayOfSize(1);
  });

  test("spawning 3 players increases length of users field by 3", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder();
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    expect(beforeChangesState.users).toBeArrayOfSize(0);
    builder.spawnPlayer({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "jalexw",
    });
    builder.spawnPlayer({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "olaura",
    });
    builder.spawnPlayer({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "haleyw",
    });
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(afterChangesState)).toBeTrue();
    expectIsTruthyObject(afterChangesState);
    expect(afterChangesState.users).toBeArrayOfSize(3);
  });
});
