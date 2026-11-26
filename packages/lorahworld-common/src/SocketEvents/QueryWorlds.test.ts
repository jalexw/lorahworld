import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createQueryWorldsResponseSchema,
  type WorldOverview,
} from "./QueryWorldsRequest";

const queryWorldsResponseSchema = createQueryWorldsResponseSchema(z);

const ADMIN_UID = "22222222-2222-2222-2222-222222222222" as const;

function worldOverview(overrides: Partial<WorldOverview> = {}): WorldOverview {
  return {
    world: {
      type: "world-definition",
      id: "lorahworld",
      name: "lorahworld",
      terrain_generator: "biome_v1",
      time_epoch_ms: 1_700_000_000_000,
      time_override: null,
      mob_spawning: "standard",
      mob_despawning: "distant",
      inventory_on_death: "keep_all",
      ground_friction: 6,
      air_friction: 1.2,
      atmosphere: "overworld",
      dungeon_portals: "enabled",
      building: "enabled",
      pvp: "enabled",
    },
    is_loaded: true,
    player_count: 3,
    dungeon: null,
    ...overrides,
  };
}

describe("queryWorlds response schema", () => {
  test("accepts a listing of worlds", () => {
    const parsed = queryWorldsResponseSchema.safeParse({
      ok: true,
      worlds: [
        worldOverview(),
        worldOverview({
          world: {
            type: "world-definition",
            id: "other_world",
            name: "Other World",
            terrain_generator: "hills_v1",
            time_epoch_ms: 1_700_000_000_000,
            time_override: {
              phase: 0.25,
              applied_at_ms: 1_700_000_100_000,
              applied_by_uid: ADMIN_UID,
            },
            mob_spawning: "peaceful",
            mob_despawning: "distant",
      inventory_on_death: "keep_all",
            ground_friction: 8,
            air_friction: 4,
            atmosphere: "cavern",
            dungeon_portals: "disabled",
            building: "disabled",
            pvp: "disabled",
          },
          is_loaded: false,
          player_count: 0,
        }),
      ],
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts an empty world listing", () => {
    const parsed = queryWorldsResponseSchema.safeParse({
      ok: true,
      worlds: [],
    });
    expect(parsed.success).toBe(true);
  });

  test("accepts a refusal with a reason", () => {
    const parsed = queryWorldsResponseSchema.safeParse({
      ok: false,
      reason: "Only admins can list worlds.",
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects a refusal without a reason", () => {
    const parsed = queryWorldsResponseSchema.safeParse({ ok: false });
    expect(parsed.success).toBe(false);
  });

  test("rejects a negative player count", () => {
    const parsed = queryWorldsResponseSchema.safeParse({
      ok: true,
      worlds: [worldOverview({ player_count: -1 })],
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects a fractional player count", () => {
    const parsed = queryWorldsResponseSchema.safeParse({
      ok: true,
      worlds: [worldOverview({ player_count: 1.5 })],
    });
    expect(parsed.success).toBe(false);
  });

  test("rejects unknown keys on a world overview", () => {
    const parsed = queryWorldsResponseSchema.safeParse({
      ok: true,
      worlds: [{ ...worldOverview(), extra: true }],
    });
    expect(parsed.success).toBe(false);
  });
});
