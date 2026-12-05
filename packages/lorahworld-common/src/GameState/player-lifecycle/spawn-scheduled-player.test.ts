import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import createDefaultGameState from "../createDefaultGameState";
import type { ILorahworldServerGameState } from "../game-state-schema";
import { spawnScheduledPlayer, spawnVitals } from "./spawn-scheduled-player";

const UID = "11111111-1111-4111-8111-111111111111";

describe("spawnVitals", () => {
  test("a fresh spawn is a full one", () => {
    expect(spawnVitals(100, 50, undefined)).toEqual({ health: 100, mana: 50 });
  });

  test("a rejoin resumes the vitals left with, capped by the maximum", () => {
    expect(spawnVitals(100, 50, { health: 30, mana: 80 })).toEqual({ health: 30, mana: 50 });
    expect(spawnVitals(100, 50, { health: 30 })).toEqual({ health: 30, mana: 50 });
  });
});

describe("spawnScheduledPlayer", () => {
  function scheduled(spawn_tick: number): ILorahworldServerGameState {
    const state: ILorahworldServerGameState = {
      ...createDefaultGameState("example"),
      users: [UID],
      server_tick: 10,
    };
    state.player_scheduled_spawns[UID] = spawn_tick;
    state.player_spawn_locations[UID] = [0, 0, 0];
    state.player_resume_states[UID] = { health: 1 };
    return state;
  }

  test("stands the player up with their vitals, the resume state spent", () => {
    const state = scheduled(10);
    const spawned = spawnScheduledPlayer(state, MockServerConfig, UID);
    expect(spawned.player_states[UID]?.health).toBe(1);
    expect(spawned.player_states[UID]?.mana).toBe(MockServerConfig.max_mana);
    expect(spawned.player_positions[UID]?.velocity).toEqual([0, 0, 0]);
    expect(spawned.player_resume_states[UID]).toBeUndefined();
    expect(state.player_resume_states[UID]).toEqual({ health: 1 });
  });

  test("refuses a spawn that is not due this tick", () => {
    expect(() => spawnScheduledPlayer(scheduled(11), MockServerConfig, UID)).toThrow(/Wrong time/);
  });
});
