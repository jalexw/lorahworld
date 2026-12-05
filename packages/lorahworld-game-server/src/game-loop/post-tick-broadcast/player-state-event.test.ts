import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import { DEFAULT_PLAYER_FRICTION_MULTIPLIER } from "@lorahworld/common/physics";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { playerStateEvent } from "./player-state-event";

const UID = "00000000-0000-4000-8000-000000000001";

function stateWithPlayer(
  player: Partial<ILorahworldServerGameState["player_states"][string]> = {},
): ILorahworldServerGameState {
  const state = structuredClone(LorahworldServerGameStateBuilder.defaultGameState(DEFAULT_WORLD_ID));
  state.player_states[UID] = { uid: UID, health: 80, max_health: 100, mana: 5, max_mana: 50, ...player };
  return state;
}

describe("playerStateEvent", () => {
  test("is null for a player with no state", () => {
    expect(playerStateEvent(stateWithPlayer(), "someone-else", 7)).toBeNull();
  });

  test("a plain survivor carries only the essentials", () => {
    expect(playerStateEvent(stateWithPlayer(), UID, 7)).toEqual({
      type: "playerStateUpdated",
      uid: UID,
      server_tick: 7,
      health: 80,
      max_health: 100,
      mana: 5,
      max_mana: 50,
      stats: createDefaultPlayerStats(),
      friction_multiplier: DEFAULT_PLAYER_FRICTION_MULTIPLIER,
    });
  });

  test("food still mending, breath and status effects ride along only while they apply", () => {
    const mending = playerStateEvent(
      stateWithPlayer({
        health_regen: { remaining: 12, per_tick: 1 },
        breath: 0,
        status_effects: [
          { effect_id: "haste", expires_tick: 90, magnitude: 1.5 },
          { effect_id: "barrier", expires_tick: 80 },
        ],
      }),
      UID,
      7,
    );
    expect(mending?.health_regen_remaining).toBe(12);
    expect(mending?.breath).toBe(0);
    expect(mending?.status_effects).toEqual([
      { effect_id: "haste", expires_tick: 90, magnitude: 1.5 },
      { effect_id: "barrier", expires_tick: 80 },
    ]);

    const spent = playerStateEvent(
      stateWithPlayer({ health_regen: { remaining: 0, per_tick: 1 }, status_effects: [] }),
      UID,
      7,
    );
    expect(spent).not.toHaveProperty("health_regen_remaining");
    expect(spent).not.toHaveProperty("breath");
    expect(spent).not.toHaveProperty("status_effects");
  });

  test("names the game mode only outside survival", () => {
    const state = stateWithPlayer();
    expect(playerStateEvent(state, UID, 7)).not.toHaveProperty("game_mode");
    state.player_game_modes = { [UID]: "spectator" };
    expect(playerStateEvent(state, UID, 7)?.game_mode).toBe("spectator");
  });
});
