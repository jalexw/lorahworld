import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "@lorahworld/common/GameState";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import gatherUpcomingSpawns from "./gather-upcoming-spawns";

describe("gatherUpcomingSpawns", () => {
  test("players with a spawn ahead and a place to spawn at", () => {
    const state = structuredClone(LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID));
    state.server_tick = 50;
    state.player_scheduled_spawns = { ahead: 80, nowhere: 80, now: 50, past: 10 };
    state.player_spawn_locations = { ahead: [0, 0, 0], now: [0, 0, 0], past: [0, 0, 0] };
    expect([...gatherUpcomingSpawns(state)]).toEqual(["ahead"]);
  });
});
