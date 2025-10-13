import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import { DefaultCharacterAppearance } from "@/player";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";

const config = MockServerConfig;

function expectIsTruthyObject(val: unknown): val is NonNullable<object> {
  expect(val).toBeObject();
  if (typeof val === "object" && !val) {
    return true;
  }
  return false;
}

describe("Spawn Player", () => {
  test("spawning a player increases length of users field by 1", () => {
    const builder =
      LorahworldServerGameStateBuilder.defaultGameStateBuilder(config);
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    expect(beforeChangesState.users).toBeArrayOfSize(0);
    builder.spawnPlayerImmediate({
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
    const builder =
      LorahworldServerGameStateBuilder.defaultGameStateBuilder(config);
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    expect(beforeChangesState.users).toBeArrayOfSize(0);
    builder.spawnPlayerImmediate({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "jalexw",
    });
    builder.spawnPlayerImmediate({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "olaura",
    });
    builder.spawnPlayerImmediate({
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
