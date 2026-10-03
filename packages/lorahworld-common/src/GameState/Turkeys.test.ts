// Wild turkeys: passive animals that the ambient spawner only puts out by
// day on the autumn forests' fallen leaves (their `spawn_terrain`), in
// their plumages, and that drop meat when hunted.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import {
  AMBIENT_SPAWN_TEST_ATTEMPTS as SPAWN_ATTEMPTS,
  carpetSpawnRing,
  spawnMany,
  typesOf,
  worldWithPlayerAtOrigin as worldWithPlayer,
} from "@/tests/ambient-spawn-test-world";
import { TURKEY_MEAT_DROP_RANGE, TURKEY_VARIANTS } from "@/Combat/animal-mob-types";
import { MIDNIGHT_PHASE, NOON_PHASE } from "@/WorldTime";
import { surfaceTerrainTypeAt } from "./surface-terrain";
import { dropMobLoot } from "./simulation/apply-mob-loot";

const config = MockServerConfig;

describe("Wild turkeys", () => {
  test("forage by day on the autumn forests' fallen leaves, beside the other animals", () => {
    const { builder, state } = worldWithPlayer();
    carpetSpawnRing(state, "AUTUMN_GRASS");
    builder.setDaylightCycle(NOON_PHASE);
    const spawned = spawnMany(builder, state);
    const turkeys = spawned.filter((mob) => mob.mob_type_id === "turkey");
    // Four in ten daytime rolls on its own ground: well clear of zero
    expect(turkeys.length).toBeGreaterThan(SPAWN_ATTEMPTS / 10);
    // The animals that roam anywhere still come out here too
    expect(typesOf(spawned).has("deer") || typesOf(spawned).has("rabbit")).toBeTrue();
    const plumages = new Set<string>(TURKEY_VARIANTS.map((variant) => variant.variant_id));
    for (const turkey of turkeys) {
      expect(plumages.has(turkey.variant_id ?? "")).toBeTrue();
    }
  });

  test("never spawn on any other ground, or where the ground is not loaded", () => {
    for (const terrain_type of ["GRASS", "SNOW", "DRY_GRASS"] as const) {
      const { builder, state } = worldWithPlayer();
      carpetSpawnRing(state, terrain_type);
      builder.setDaylightCycle(NOON_PHASE);
      const spawned = spawnMany(builder, state);
      expect(spawned.length).toBeGreaterThan(0);
      expect(typesOf(spawned).has("turkey")).toBeFalse();
    }
    const { builder, state } = worldWithPlayer();
    state.terrain = { terrains: {}, chunks: {} };
    builder.setDaylightCycle(NOON_PHASE);
    expect(typesOf(spawnMany(builder, state)).has("turkey")).toBeFalse();
  });

  test("keep out of the dark with the other animals", () => {
    const { builder, state } = worldWithPlayer();
    carpetSpawnRing(state, "AUTUMN_GRASS");
    builder.setDaylightCycle(MIDNIGHT_PHASE);
    const spawned = spawnMany(builder, state);
    expect(spawned.length).toBeGreaterThan(0);
    expect(typesOf(spawned).has("turkey")).toBeFalse();
  });

  test("drop meat when hunted", () => {
    const { state } = worldWithPlayer();
    const ids = dropMobLoot(
      { state, config, logger, livingPlayers: [], log: () => {}, roll: () => 0 },
      { mob_type_id: "turkey", position: [3, 0, 3] },
    );
    expect(ids.map((id) => state.dropped_items[id]!.item)).toEqual([
      expect.objectContaining({ item_type_id: "meat", quantity: TURKEY_MEAT_DROP_RANGE[0] }),
    ]);
  });
});

describe("surfaceTerrainTypeAt", () => {
  test("reads the loaded surface under a point, and null off the loaded world", () => {
    const { state } = worldWithPlayer();
    carpetSpawnRing(state, "AUTUMN_GRASS");
    expect(surfaceTerrainTypeAt(state, config.chunk_size, 10.5, -30.25)).toBe("AUTUMN_GRASS");
    expect(surfaceTerrainTypeAt(state, config.chunk_size, 10_000, 10_000)).toBeNull();
  });
});
