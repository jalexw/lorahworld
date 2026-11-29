// Each biome's own animal: the sheep of the grasslands, the mountain goats
// of the stone and snow, the penguins of the ice and the camels of the
// sand. Passive animals that the ambient spawner only puts out by day on
// their own ground (their `spawn_terrain`), in their variants, beside the
// deer and rabbits that roam anywhere — and that drop meat when hunted.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import {
  AMBIENT_SPAWN_TEST_ATTEMPTS,
  carpetSpawnRing,
  spawnMany,
  typesOf,
  worldWithPlayerAtOrigin,
} from "@/tests/ambient-spawn-test-world";
import { getMobTypeDefinition, type MobTypeId } from "@/Combat/MobType";
import { listMobVariants } from "@/Combat/mob-variants";
import { SHEEP_MEAT_DROP_RANGE } from "@/Combat/sheep-mob-type";
import { MOUNTAIN_GOAT_MEAT_DROP_RANGE } from "@/Combat/mountain-goat-mob-type";
import { CAMEL_MEAT_DROP_RANGE } from "@/Combat/camel-mob-type";
import type { TerrainType } from "@/Terrain";
import { MIDNIGHT_PHASE, NOON_PHASE } from "@/WorldTime";
import { dropMobLoot } from "./simulation/apply-mob-loot";

const BIOME_ANIMALS = [
  "sheep",
  "mountain_goat",
  "penguin",
  "camel",
] as const satisfies readonly MobTypeId[];

/** Spawn a world's worth of daytime (or night-time) mobs on one ground. */
function spawnOn(terrain_type: TerrainType | null, phase: number = NOON_PHASE) {
  const { builder, state } = worldWithPlayerAtOrigin();
  if (terrain_type) {
    carpetSpawnRing(state, terrain_type);
  } else {
    state.terrain = { terrains: {}, chunks: {} };
  }
  builder.setDaylightCycle(phase);
  return spawnMany(builder, state);
}

/** Drop a slain mob's loot with every roll pinned to `roll`. */
function lootOf(mob_type_id: MobTypeId, roll: number) {
  const { state } = worldWithPlayerAtOrigin();
  const ids = dropMobLoot(
    { state, config: MockServerConfig, logger, livingPlayers: [], log: () => {}, roll: () => roll },
    { mob_type_id, position: [3, 0, 3] },
  );
  return ids.map((id) => state.dropped_items[id]!.item);
}

describe("Biome animals", () => {
  for (const mob_type_id of BIOME_ANIMALS) {
    const definition = getMobTypeDefinition(mob_type_id);
    for (const ground of definition.spawn_terrain ?? []) {
      test(`${definition.display_name.toLowerCase()}s come out by day on ${ground}, in their variants, beside the roaming animals`, () => {
        const spawned = spawnOn(ground);
        const own = spawned.filter((mob) => mob.mob_type_id === mob_type_id);
        // A quarter or more of the daytime rolls on its own ground: well
        // clear of zero
        expect(own.length).toBeGreaterThan(AMBIENT_SPAWN_TEST_ATTEMPTS / 10);
        expect(typesOf(spawned).has("deer") || typesOf(spawned).has("rabbit")).toBeTrue();
        const variants = new Set(listMobVariants(definition).map((variant) => variant.variant_id));
        expect(variants.size).toBeGreaterThan(1);
        for (const mob of own) {
          expect(variants.has(mob.variant_id ?? "")).toBeTrue();
        }
      });
    }
  }

  test("never come out on ground no biome animal is bound to, or where the ground is not loaded", () => {
    for (const ground of ["DIRT", "AUTUMN_GRASS", null] as const) {
      const spawned = spawnOn(ground);
      expect(spawned.length).toBeGreaterThan(0);
      for (const mob_type_id of BIOME_ANIMALS) {
        expect(typesOf(spawned).has(mob_type_id)).toBeFalse();
      }
    }
  });

  test("keep to their own ground: no camels on the snow, no penguins in the grass", () => {
    const snow = typesOf(spawnOn("SNOW"));
    expect(snow.has("camel")).toBeFalse();
    expect(snow.has("sheep")).toBeFalse();
    const grass = typesOf(spawnOn("GRASS"));
    expect(grass.has("penguin")).toBeFalse();
    expect(grass.has("mountain_goat")).toBeFalse();
    expect(grass.has("camel")).toBeFalse();
  });

  test("keep out of the dark with the other animals", () => {
    for (const ground of ["SNOW", "SAND", "GRASS"] as const) {
      const spawned = spawnOn(ground, MIDNIGHT_PHASE);
      expect(spawned.length).toBeGreaterThan(0);
      for (const mob_type_id of BIOME_ANIMALS) {
        expect(typesOf(spawned).has(mob_type_id)).toBeFalse();
      }
    }
  });

  test("drop meat when hunted — a penguin only half the time", () => {
    const ranges = [
      ["sheep", SHEEP_MEAT_DROP_RANGE],
      ["mountain_goat", MOUNTAIN_GOAT_MEAT_DROP_RANGE],
      ["camel", CAMEL_MEAT_DROP_RANGE],
    ] as const;
    for (const [mob_type_id, range] of ranges) {
      // A sheep slain unshorn sheds some of its fleece besides (see
      // ShepherdingAndBeds.test.ts)
      const meatOf = (roll: number) =>
        lootOf(mob_type_id, roll).filter((item) => item.item_type_id === "meat");
      expect(meatOf(0)).toEqual([
        expect.objectContaining({ item_type_id: "meat", quantity: range[0] }),
      ]);
      expect(meatOf(0.999999)).toEqual([
        expect.objectContaining({ item_type_id: "meat", quantity: range[1] }),
      ]);
    }
    expect(lootOf("sheep", 0).map((item) => item.item_type_id)).toEqual(["meat", "wool"]);
    expect(lootOf("penguin", 0)).toEqual([
      expect.objectContaining({ item_type_id: "meat", quantity: 1 }),
    ]);
    expect(lootOf("penguin", 0.999999)).toEqual([]);
  });
});
