import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import { DefaultCharacterAppearance } from "@/player";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import type { JoinGameRequest } from "@/JoinGameRequest";

const config = MockServerConfig;

function expectIsTruthyObject(val: unknown): val is NonNullable<object> {
  expect(val).toBeObject();
  if (typeof val === "object" && !val) {
    return true;
  }
  return false;
}

const username = "jalexw" as const satisfies string;
const examplePlayerJoinRequest: JoinGameRequest = {
  appearance: DefaultCharacterAppearance,
  game_server_url: "http://localhost:4269",
  type: "join",
  username,
} as const;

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
    builder.joinGame(examplePlayerJoinRequest);
    expect(builder.exportState().users).toBeArrayOfSize(1);
    builder.spawnPlayerImmediate(examplePlayerJoinRequest.username);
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
    builder.joinGame({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "jalexw",
    });
    builder.spawnPlayerImmediate("jalexw");
    builder.joinGame({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "olaura",
    });
    builder.spawnPlayerImmediate("olaura");
    builder.joinGame({
      appearance: DefaultCharacterAppearance,
      game_server_url: "http://localhost:4269",
      type: "join",
      username: "haleyw",
    });
    builder.spawnPlayerImmediate("haleyw");
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(afterChangesState)).toBeTrue();
    expectIsTruthyObject(afterChangesState);
    expect(afterChangesState.users).toBeArrayOfSize(3);
  });

  test("scheduling a player to be spawned does not immediately spawn them", () => {
    const builder =
      LorahworldServerGameStateBuilder.defaultGameStateBuilder(config);
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    builder.joinGame(examplePlayerJoinRequest);
    expect(builder.exportState().users).toBeArrayOfSize(1);
    expect(builder.exportState().users[0]).toBe(
      examplePlayerJoinRequest.username,
    );
  });

  test("scheduling a player to be spawned will not work if they are not in the game", () => {
    const builder =
      LorahworldServerGameStateBuilder.defaultGameStateBuilder(config);
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);

    const TIME_AHEAD: number = 10;

    let errorThrown: boolean = false;
    try {
      builder.schedulePlayerSpawn(
        // @ts-expect-error
        {
          appearance: DefaultCharacterAppearance,
          game_server_url: "http://localhost:4269",
          type: "join",
          username: "jalexw",
        },
        TIME_AHEAD,
      );
    } catch (e: unknown) {
      errorThrown = true;
    }

    expect(
      errorThrown,
      "Don't schedule a player to be spawned before they join the game!",
    ).toBeTrue();
  });
});
