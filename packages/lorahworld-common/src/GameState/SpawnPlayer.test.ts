import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import logger from "@/tests/TestsLogger";
import isPlayerAlive from "./isPlayerAlive";
import {
  DefaultCharacterAppearance,
  type Character,
  type PlayerAppearanceDefinition,
} from "@/player";
import { z } from "zod";

function isValidUuid(val: unknown): val is string {
  return z.string().uuid().safeParse(val).success;
}

const config = MockServerConfig;

function expectIsTruthyObject(val: unknown): val is NonNullable<object> {
  expect(val).toBeObject();
  if (typeof val === "object" && !val) {
    return true;
  }
  return false;
}

function characterFor(
  owner_uid: string,
  name: string,
  appearance: PlayerAppearanceDefinition = DefaultCharacterAppearance,
): Character {
  return {
    character_id: crypto.randomUUID(),
    owner_uid,
    name,
    appearance,
  };
}

function joinRequestFor(
  uid: string,
  name: string,
  appearance?: PlayerAppearanceDefinition,
): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: characterFor(uid, name, appearance),
  };
}

const uid = crypto.randomUUID();
const examplePlayerJoinRequest: WorldJoinRequest = joinRequestFor(uid, "jalexw");

describe("Spawn Player", () => {
  test("spawning a player increases length of users field by 1", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger
    });
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    expect(beforeChangesState.users).toBeArrayOfSize(0);
    builder.joinGame(examplePlayerJoinRequest);
    expect(builder.exportState().users).toBeArrayOfSize(1);
    const uid = examplePlayerJoinRequest.uid;
    expect(isValidUuid(uid)).toBeTrue();
    builder.spawnPlayerImmediate(uid);
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(afterChangesState)).toBeTrue();
    expectIsTruthyObject(afterChangesState);
    expect(afterChangesState.users).toBeArrayOfSize(1);

    expect(afterChangesState.users[0]).toBe(uid);
    expect(afterChangesState.player_positions[uid]).toBeTruthy();
    expect(afterChangesState.player_spawn_locations[uid]).toBeTruthy();
    expect(isPlayerAlive(afterChangesState, uid)).toBeTrue();
  });

  test("spawning 3 players increases length of users field by 3", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      logger,
      config,
    });
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    expect(beforeChangesState.users).toBeArrayOfSize(0);
    const uid1: string = crypto.randomUUID();
    builder.joinGame(joinRequestFor(uid1, "jalexw"));
    builder.spawnPlayerImmediate(uid1);
    const uid2: string = crypto.randomUUID()
    builder.joinGame(joinRequestFor(uid2, "lorah"));
    builder.spawnPlayerImmediate(uid2);
    const uid3: string = crypto.randomUUID()
    builder.joinGame(joinRequestFor(uid3, "haleyw"));
    builder.spawnPlayerImmediate(uid3);
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(afterChangesState)).toBeTrue();
    expectIsTruthyObject(afterChangesState);
    expect(afterChangesState.users).toBeArrayOfSize(3);
    expect(afterChangesState.player_positions[uid1]).toBeTruthy();
    expect(afterChangesState.player_positions[uid2]).toBeTruthy();
    expect(afterChangesState.player_positions[uid3]).toBeTruthy();
    expect(isPlayerAlive(afterChangesState, uid1)).toBeTrue();
    expect(isPlayerAlive(afterChangesState, uid2)).toBeTrue();
    expect(isPlayerAlive(afterChangesState, uid3)).toBeTrue();
  });

  test("joining a game does not immediately spawn a player", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger
    });
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);
    builder.joinGame(examplePlayerJoinRequest);
    const uid: string = examplePlayerJoinRequest.uid;
    const state: ILorahworldServerGameState = builder.exportState();
    expect(state.users).toBeArrayOfSize(1);
    expect(state.users[0]).toBe(uid);
    expect(state.player_positions[uid]).toBeFalsy();
    expect(state.player_scheduled_spawns[uid]).toBeFalsy();
    expect(state.player_spawn_locations[uid]).toBeFalsy();
    expect(state.latest_player_inputs?.[uid]).toBeFalsy();
    expect(isPlayerAlive(state, uid)).toBeFalse();
  });

  test("scheduling a player to be spawned will not work if they are not in the game", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      logger,
      config
    });
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);

    const TIME_AHEAD: number = 10;

    let errorThrown: boolean = false;
    try {
      builder.schedulePlayerSpawn(crypto.randomUUID(), TIME_AHEAD);
    } catch (e: unknown) {
      errorThrown = true;
    }

    expect(
      errorThrown,
      "Don't schedule a player to be spawned before they join the game!",
    ).toBeTrue();
  });

  test("scheduling a player to be spawned will set a spawn location but not modify position", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      logger,
      config
    });
    const beforeChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(isValidGameState(beforeChangesState)).toBeTrue();
    expectIsTruthyObject(beforeChangesState);

    builder.joinGame(examplePlayerJoinRequest);
    const uid: string = examplePlayerJoinRequest.uid;
    expect(isPlayerAlive(builder.exportState(), uid)).toBeFalse();
    builder.schedulePlayerSpawn(uid);
    expect(isPlayerAlive(builder.exportState(), uid)).toBeFalse();
    const afterChangesState: ILorahworldServerGameState = {
      ...builder.exportState(),
    };
    expect(afterChangesState.player_spawn_locations[uid]).toBeTruthy();
    expect(afterChangesState.player_spawn_locations[uid]![0]).toBeNumber();
    expect(afterChangesState.player_spawn_locations[uid]![1]).toBeNumber();
    expect(afterChangesState.player_spawn_locations[uid]![2]).toBeNumber();
    expect(afterChangesState.player_scheduled_spawns[uid]).toBeTruthy();
    expect(afterChangesState.player_scheduled_spawns[uid]).toBeNumber();
    expect(afterChangesState.player_scheduled_spawns[uid]).toBeGreaterThan(
      afterChangesState.server_tick,
    );
    expect(afterChangesState.player_positions[uid]).toBeFalsy();
    expect(afterChangesState.users).toContain(uid);
  });
});

describe("Player identity in game state", () => {
  test("joinGame stores the player's character id and name", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger,
    });
    const uid: string = crypto.randomUUID();
    const joinReq: WorldJoinRequest = joinRequestFor(uid, "jalexw");
    builder.joinGame(joinReq);
    const state: ILorahworldServerGameState = builder.exportState();
    expect(state.player_character_ids[uid]).toBe(joinReq.character.character_id);
    expect(state.player_character_names[uid]).toBe("jalexw");
    expect(isValidGameState(state)).toBeTrue();
  });

  test("joinGame stores the character's appearance", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger,
    });
    const uid: string = crypto.randomUUID();
    const appearance: PlayerAppearanceDefinition = {
      ...DefaultCharacterAppearance,
      shirtColor: "#00ff00",
    };
    builder.joinGame(joinRequestFor(uid, "haleyw", appearance));
    const state: ILorahworldServerGameState = builder.exportState();
    expect(state.player_appearances[uid]).toEqual(appearance);
    expect(isValidGameState(state)).toBeTrue();
  });

  test("leaveGame removes the player's character identity and appearance", () => {
    const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
      world_id: "example",
      config,
      logger,
    });
    const uid: string = crypto.randomUUID();
    builder.joinGame(joinRequestFor(uid, "jalexw"));
    expect(builder.exportState().player_character_names[uid]).toBe("jalexw");
    expect(builder.exportState().player_character_ids[uid]).toBeTruthy();
    expect(builder.exportState().player_appearances[uid]).toBeTruthy();

    builder.leaveGame(uid);
    const state: ILorahworldServerGameState = builder.exportState();
    expect(state.player_character_ids[uid]).toBeUndefined();
    expect(state.player_character_names[uid]).toBeUndefined();
    expect(state.player_appearances[uid]).toBeUndefined();
    expect(state.users).not.toContain(uid);
    expect(isValidGameState(state)).toBeTrue();
  });
});
