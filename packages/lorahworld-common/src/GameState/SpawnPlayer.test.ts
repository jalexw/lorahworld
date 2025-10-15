import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import { DefaultCharacterAppearance } from "@/player";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import type { JoinGameRequest } from "@/JoinGameRequest";
import TestsLogger from "@/tests/TestsLogger";
import isPlayerAlive from "./isPlayerAlive";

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
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder(
      config,
      TestsLogger,
    );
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
    const username = examplePlayerJoinRequest.username;
    expect(afterChangesState.users[0]).toBe(username);
    expect(afterChangesState.player_positions[username]).toBeTruthy();
    expect(afterChangesState.player_spawn_locations[username]).toBeTruthy();
    expect(afterChangesState.player_appearances[username]).toBeTruthy();
    expect(isPlayerAlive(afterChangesState, "jalexw")).toBeTrue();
  });

  test("spawning 3 players increases length of users field by 3", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder(
      config,
      TestsLogger,
    );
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
    expect(afterChangesState.player_positions["jalexw"]).toBeTruthy();
    expect(afterChangesState.player_positions["olaura"]).toBeTruthy();
    expect(afterChangesState.player_positions["haleyw"]).toBeTruthy();
    expect(isPlayerAlive(afterChangesState, "jalexw")).toBeTrue();
    expect(isPlayerAlive(afterChangesState, "olaura")).toBeTrue();
    expect(isPlayerAlive(afterChangesState, "haleyw")).toBeTrue();
  });

  test("joining a game does not immediately spawn a player", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder(
      config,
      TestsLogger,
    );
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    builder.joinGame(examplePlayerJoinRequest);
    const username: string = examplePlayerJoinRequest.username;
    const state: ILorahworldServerGameState = builder.exportState();
    expect(state.users).toBeArrayOfSize(1);
    expect(state.users[0]).toBe(username);
    expect(state.player_positions[username]).toBeFalsy();
    expect(state.player_scheduled_spawns[username]).toBeFalsy();
    expect(state.player_spawn_locations[username]).toBeFalsy();
    expect(state.latest_player_inputs?.[username]).toBeFalsy();
    expect(state.player_appearances[username]).toBeTruthy();
    expect(isPlayerAlive(state, username)).toBeFalse();
  });

  test("scheduling a player to be spawned will not work if they are not in the game", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder(
      config,
      TestsLogger,
    );
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);

    const TIME_AHEAD: number = 10;

    let errorThrown: boolean = false;
    try {
      builder.schedulePlayerSpawn("jalexw", TIME_AHEAD);
    } catch (e: unknown) {
      errorThrown = true;
    }

    expect(
      errorThrown,
      "Don't schedule a player to be spawned before they join the game!",
    ).toBeTrue();
  });

  test("scheduling a player to be spawned will set a spawn location but not modify position", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder(
      config,
      TestsLogger,
    );
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);

    builder.joinGame(examplePlayerJoinRequest);
    const username: string = examplePlayerJoinRequest.username;
    expect(isPlayerAlive(builder.exportState(), username)).toBeFalse();
    builder.schedulePlayerSpawn(username);
    expect(isPlayerAlive(builder.exportState(), username)).toBeFalse();
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(afterChangesState.player_spawn_locations[username]).toBeTruthy();
    expect(afterChangesState.player_spawn_locations[username]![0]).toBeNumber();
    expect(afterChangesState.player_spawn_locations[username]![1]).toBeNumber();
    expect(afterChangesState.player_spawn_locations[username]![2]).toBeNumber();
    expect(afterChangesState.player_scheduled_spawns[username]).toBeTruthy();
    expect(afterChangesState.player_scheduled_spawns[username]).toBeNumber();
    expect(afterChangesState.player_scheduled_spawns[username]).toBeGreaterThan(
      afterChangesState.server_time,
    );
    expect(afterChangesState.player_positions[username]).toBeFalsy();
    expect(afterChangesState.users).toContain(username);
  });
});
