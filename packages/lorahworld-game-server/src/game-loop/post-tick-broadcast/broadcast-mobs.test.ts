import { describe, expect, test } from "bun:test";
import { getMobTypeDefinition, type ServerMobState } from "@lorahworld/common/Combat";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import { mobStateEvent } from "./broadcast-mobs";

const STAMP = { world_id: DEFAULT_WORLD_ID, server_tick: 100, timestamp: 123_456 };

function mob(extra: Partial<ServerMobState> = {}): ServerMobState {
  return {
    mob_id: "00000000-0000-4000-8000-0000000000aa",
    mob_type_id: "slime",
    position: [1, 2, 3],
    velocity: [0, 0, 0],
    health: 4,
    facing_yaw: 0.5,
    wander_yaw: 0,
    next_wander_tick: 0,
    ...extra,
  };
}

describe("mobStateEvent", () => {
  test("a plain mob: its type's max health, the tick's stamps, nothing optional", () => {
    expect(mobStateEvent(mob(), STAMP)).toEqual({
      type: "mobStateUpdated",
      world: DEFAULT_WORLD_ID,
      mob_id: "00000000-0000-4000-8000-0000000000aa",
      mob_type_id: "slime",
      position: [1, 2, 3],
      velocity: [0, 0, 0],
      health: 4,
      max_health: getMobTypeDefinition("slime").max_health,
      facing_yaw: 0.5,
      server_tick: 100,
      server_timestamp: 123_456,
    });
  });

  test("status effects go out as their ids", () => {
    const event = mobStateEvent(
      mob({ status_effects: [{ effect_id: "chilled", expires_tick: 140, magnitude: 0.5 }] }),
      STAMP,
    );
    expect(event.status_effects).toEqual(["chilled"]);
    expect(mobStateEvent(mob({ status_effects: [] }), STAMP)).not.toHaveProperty("status_effects");
  });

  test("shorn only until the fleece grows back", () => {
    expect(mobStateEvent(mob({ shorn_until_tick: 101 }), STAMP).shorn).toBe(true);
    expect(mobStateEvent(mob({ shorn_until_tick: 100 }), STAMP)).not.toHaveProperty("shorn");
  });
});
