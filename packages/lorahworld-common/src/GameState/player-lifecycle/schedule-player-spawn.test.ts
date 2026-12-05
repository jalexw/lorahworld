import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import createDefaultGameState from "../createDefaultGameState";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { playersDueToSpawn, schedulePlayerSpawn } from "./schedule-player-spawn";

const UID = "11111111-1111-4111-8111-111111111111";

function stateWithPlayer(): ILorahworldServerGameState {
  return { ...createDefaultGameState("example"), users: [UID], server_tick: 100 };
}

function schedule(state: ILorahworldServerGameState, time_ahead?: number): ILorahworldServerGameState {
  return schedulePlayerSpawn(
    { state, config: MockServerConfig, logger, logSpawnPoint: (): void => {} },
    UID,
    time_ahead,
  );
}

describe("schedulePlayerSpawn", () => {
  test("schedules the spawn time_ahead ticks from now, at the resume position first", () => {
    const state = stateWithPlayer();
    state.player_resume_states[UID] = { position: [4, 5, 6] };
    const scheduled = schedule(state, 3);
    expect(scheduled.player_scheduled_spawns[UID]).toBe(103);
    expect(scheduled.player_spawn_locations[UID]).toEqual([4, 5, 6]);
    expect(state.player_scheduled_spawns[UID]).toBeUndefined();
  });

  test("defaults to the configured respawn time", () => {
    const scheduled = schedule(stateWithPlayer());
    expect(scheduled.player_scheduled_spawns[UID]).toBe(100 + MockServerConfig.respawn_time);
  });

  test("refuses a player not in the game, or a time that is not a whole tick count", () => {
    expect(() => schedule(createDefaultGameState("example"))).toThrow(/not found/);
    expect(() => schedule(stateWithPlayer(), 1.5)).toThrow(TypeError);
    expect(() => schedule(stateWithPlayer(), -1)).toThrow(TypeError);
  });
});

describe("playersDueToSpawn", () => {
  test("picks the dead players whose spawn is this very tick", () => {
    const state = stateWithPlayer();
    const LATER = "22222222-2222-4222-8222-222222222222";
    state.player_scheduled_spawns[UID] = 100;
    state.player_scheduled_spawns[LATER] = 101;
    state.player_spawn_locations[UID] = [0, 0, 0];
    expect([...playersDueToSpawn(state, [UID, LATER])]).toEqual([UID]);
  });

  test("refuses a due spawn with no spot to spawn at", () => {
    const state = stateWithPlayer();
    state.player_scheduled_spawns[UID] = 100;
    expect(() => playersDueToSpawn(state, [UID])).toThrow(/spawn location/);
  });
});
