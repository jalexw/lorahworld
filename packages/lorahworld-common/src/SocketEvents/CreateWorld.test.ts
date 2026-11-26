import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createCreateWorldRequestSchema,
  createCreateWorldResponseSchema,
  type CreateWorldRequest,
} from "./CreateWorldRequest";
import type { WorldDefinition } from "@/WorldDefinition";
import { MAX_MOVEMENT_FRICTION } from "@/physics/MovementFriction";

const createWorldRequestSchema = createCreateWorldRequestSchema(z);
const createWorldResponseSchema = createCreateWorldResponseSchema(z);

const REQUEST: CreateWorldRequest = {
  id: "far_realm-2",
  name: "Far Realm",
  terrain_generator: "biome_v1",
  atmosphere: "overworld",
  mob_spawning: "standard",
  mob_despawning: "distant",
  inventory_on_death: "keep_all",
  dungeon_portals: "enabled",
  building: "enabled",
  pvp: "enabled",
  ground_friction: 11,
  air_friction: 1.9,
};

describe("createWorld request schema", () => {
  test("accepts a full world request", () => {
    expect(createWorldRequestSchema.safeParse(REQUEST).success).toBe(true);
  });

  test("accepts a test world fixture's generator and settings", () => {
    const parsed = createWorldRequestSchema.safeParse({
      ...REQUEST,
      id: "test-flat",
      terrain_generator: "test_flat_v1",
      mob_spawning: "no-mobs",
      mob_despawning: "never",
    });
    expect(parsed.success).toBe(true);
  });

  test("rejects ids a chat command could not name", () => {
    for (const id of ["far realm", "far/realm", "", "x".repeat(33)]) {
      expect(createWorldRequestSchema.safeParse({ ...REQUEST, id }).success).toBe(
        false,
      );
    }
  });

  test("rejects an empty name", () => {
    expect(
      createWorldRequestSchema.safeParse({ ...REQUEST, name: "" }).success,
    ).toBe(false);
  });

  test("rejects unknown settings and out-of-range friction", () => {
    expect(
      createWorldRequestSchema.safeParse({ ...REQUEST, atmosphere: "space" })
        .success,
    ).toBe(false);
    expect(
      createWorldRequestSchema.safeParse({ ...REQUEST, mob_spawning: "lots" })
        .success,
    ).toBe(false);
    expect(
      createWorldRequestSchema.safeParse({ ...REQUEST, ground_friction: -1 })
        .success,
    ).toBe(false);
    expect(
      createWorldRequestSchema.safeParse({
        ...REQUEST,
        air_friction: MAX_MOVEMENT_FRICTION + 1,
      }).success,
    ).toBe(false);
  });

  test("rejects missing fields and unknown keys", () => {
    const { terrain_generator: _omitted, ...missing } = REQUEST;
    expect(createWorldRequestSchema.safeParse(missing).success).toBe(false);
    expect(
      createWorldRequestSchema.safeParse({ ...REQUEST, time_epoch_ms: 0 })
        .success,
    ).toBe(false);
  });
});

describe("createWorld response schema", () => {
  test("accepts the stored world", () => {
    const world: WorldDefinition = {
      type: "world-definition",
      ...REQUEST,
      time_epoch_ms: 1_000,
      time_override: null,
    };
    expect(createWorldResponseSchema.safeParse({ ok: true, world }).success).toBe(
      true,
    );
  });

  test("accepts a refusal with a reason, not without one", () => {
    expect(
      createWorldResponseSchema.safeParse({
        ok: false,
        reason: "A world with id 'far_realm' already exists.",
      }).success,
    ).toBe(true);
    expect(
      createWorldResponseSchema.safeParse({ ok: false, reason: "" }).success,
    ).toBe(false);
  });
});
