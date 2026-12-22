import { describe, expect, test } from "bun:test";
import {
  allowsAnyMobs,
  canMobSpawnOnTerrain,
  countMobsByTemperament,
  countMobsOfType,
  filterMobsSpawningOnTerrain,
  hasMobPopulationRoom,
  isMobTemperamentAllowed,
  MOB_SPAWNING_TEMPERAMENTS,
  getMobSpawnLight,
  getMobSpawnShare,
  listAmbientSpawnPool,
  MOB_POPULATION_CAPS,
  pickWeightedMobType,
} from "./mob-spawn-pool";
import { getMobTypeDefinition, listMobTypeDefinitions } from "./MobType";
import { MOB_SPAWNING_SETTINGS } from "@/WorldDefinition";
import {
  MAX_HOSTILE_MOBS_PER_WORLD,
  MAX_PASSIVE_MOBS_PER_WORLD,
} from "./combat-constants";
import { BEAR_MAX_PER_WORLD } from "./bear-mob-type";
import { TURKEY_SPAWN_TERRAIN } from "./animal-mob-types";
import { SHEEP_SPAWN_TERRAIN } from "./sheep-mob-type";
import { MOUNTAIN_GOAT_SPAWN_TERRAIN } from "./mountain-goat-mob-type";
import { PENGUIN_SPAWN_TERRAIN } from "./penguin-mob-type";
import { CAMEL_SPAWN_TERRAIN } from "./camel-mob-type";

const ids = (pool: readonly { mob_type_id: string }[]): string[] =>
  pool.map((definition) => definition.mob_type_id).sort();

describe("mob spawn pool", () => {
  test("the dark brings out the monsters, the daylight the animals — and the bear", () => {
    expect(getMobSpawnLight(true)).toBe("darkness");
    expect(getMobSpawnLight(false)).toBe("daylight");
    // The evil wizard has no spawn weight: it only guards its totems — nor
    // do the dungeon dwellers (wraith, stone golem, broodmother)
    expect(ids(listAmbientSpawnPool("darkness"))).toEqual([
      "cave_spider",
      "goblin",
      "imp",
      "skeleton",
      "slime",
    ]);
    expect(ids(listAmbientSpawnPool("daylight"))).toEqual([
      "bear",
      "camel",
      "deer",
      "mountain_goat",
      "penguin",
      "rabbit",
      "sheep",
      "turkey",
    ]);
    for (const definition of listAmbientSpawnPool("darkness")) {
      expect(definition.temperament).toBe("hostile");
    }
    // By day everything grazes except the bear, which is no prey
    for (const definition of listAmbientSpawnPool("daylight")) {
      expect(definition.temperament).toBe(
        definition.mob_type_id === "bear" ? "hostile" : "passive",
      );
    }
  });

  test("every animal is passive and harmless", () => {
    for (const definition of listMobTypeDefinitions()) {
      if (definition.temperament !== "passive") {
        continue;
      }
      expect(definition.attack_damage).toBe(0);
      expect(definition.aggro_radius).toBe(0);
      expect(definition.ranged_attack).toBeUndefined();
      // It flees faster than it wanders — unless it is staked to the
      // ground (the tutorial's training dummy), never moving at all
      if (definition.stationary) {
        expect(definition.move_speed).toBe(0);
        expect(definition.wander_speed).toBe(0);
      } else {
        expect(definition.move_speed).toBeGreaterThan(definition.wander_speed);
      }
    }
  });

  test("a ground-bound animal only joins the pool on its own ground", () => {
    const turkey = getMobTypeDefinition("turkey");
    expect(turkey.spawn_terrain).toEqual(TURKEY_SPAWN_TERRAIN);
    expect(canMobSpawnOnTerrain(turkey, "AUTUMN_GRASS")).toBeTrue();
    expect(canMobSpawnOnTerrain(turkey, "GRASS")).toBeFalse();
    // Unloaded ground: only the types that spawn anywhere
    expect(canMobSpawnOnTerrain(turkey, null)).toBeFalse();
    for (const id of ["deer", "rabbit", "bear", "slime"] as const) {
      expect(canMobSpawnOnTerrain(getMobTypeDefinition(id), null)).toBeTrue();
      expect(canMobSpawnOnTerrain(getMobTypeDefinition(id), "AUTUMN_GRASS")).toBeTrue();
    }
    const daylight = listAmbientSpawnPool("daylight");
    expect(ids(filterMobsSpawningOnTerrain(daylight, "AUTUMN_GRASS"))).toEqual([
      "bear",
      "deer",
      "rabbit",
      "turkey",
    ]);
    // Ground no animal is bound to: only the ones that roam anywhere
    expect(ids(filterMobsSpawningOnTerrain(daylight, "DIRT"))).toEqual(["bear", "deer", "rabbit"]);
    expect(ids(filterMobsSpawningOnTerrain(daylight, null))).toEqual(["bear", "deer", "rabbit"]);
  });

  test("each biome's own animal joins the roaming ones on its ground", () => {
    expect(getMobTypeDefinition("sheep").spawn_terrain).toEqual(SHEEP_SPAWN_TERRAIN);
    expect(getMobTypeDefinition("mountain_goat").spawn_terrain).toEqual(
      MOUNTAIN_GOAT_SPAWN_TERRAIN,
    );
    expect(getMobTypeDefinition("penguin").spawn_terrain).toEqual(PENGUIN_SPAWN_TERRAIN);
    expect(getMobTypeDefinition("camel").spawn_terrain).toEqual(CAMEL_SPAWN_TERRAIN);
    const roaming = ["bear", "deer", "rabbit"];
    const daylight = listAmbientSpawnPool("daylight");
    const expected: Record<string, string[]> = {
      GRASS: ["sheep"],
      STONE: ["mountain_goat"],
      // The snowfields are shared by the goats and the penguins
      SNOW: ["mountain_goat", "penguin"],
      ICE: ["penguin"],
      GRAVEL: ["penguin"],
      SAND: ["camel"],
      DRY_GRASS: ["camel"],
      AUTUMN_GRASS: ["turkey"],
      // A paved street is no animal's own ground — no penguins, as on gravel
      COBBLESTONE: [],
    };
    for (const [ground, own] of Object.entries(expected)) {
      expect(ids(filterMobsSpawningOnTerrain(daylight, ground as never))).toEqual(
        [...roaming, ...own].sort(),
      );
    }
    // None of them is a creature of the dark
    for (const id of ["sheep", "mountain_goat", "penguin", "camel"] as const) {
      expect(getMobTypeDefinition(id).spawns_in).toBe("daylight");
      expect(getMobTypeDefinition(id).temperament).toBe("passive");
    }
  });

  test("spawn shares split each light's pool by weight", () => {
    expect(getMobSpawnShare(getMobTypeDefinition("slime"))).toBeCloseTo(7 / 21);
    expect(getMobSpawnShare(getMobTypeDefinition("imp"))).toBeCloseTo(3 / 21);
    expect(getMobSpawnShare(getMobTypeDefinition("goblin"))).toBeCloseTo(4 / 21);
    expect(getMobSpawnShare(getMobTypeDefinition("skeleton"))).toBeCloseTo(4 / 21);
    expect(getMobSpawnShare(getMobTypeDefinition("cave_spider"))).toBeCloseTo(3 / 21);
    expect(getMobSpawnShare(getMobTypeDefinition("deer"))).toBeCloseTo(2 / 6);
    expect(getMobSpawnShare(getMobTypeDefinition("rabbit"))).toBeCloseTo(3 / 6);
    expect(getMobSpawnShare(getMobTypeDefinition("bear"))).toBeCloseTo(1 / 6);
    for (const id of ["evil_wizard", "wraith", "stone_golem", "broodmother"] as const) {
      expect(getMobSpawnShare(getMobTypeDefinition(id))).toBe(0);
    }
    // The turkey is quoted on its own ground, against everything out by
    // day there too: deer (2), rabbits (3), the bear (1) and itself (4)
    expect(getMobSpawnShare(getMobTypeDefinition("turkey"))).toBeCloseTo(4 / 10);
    // So is each biome's own animal, on the first ground it spawns on: the
    // sheep on grass, the goat on stone, the penguin on ice (none of them
    // shared with another ground-bound animal) and the camel on sand
    expect(getMobSpawnShare(getMobTypeDefinition("sheep"))).toBeCloseTo(3 / 9);
    expect(getMobSpawnShare(getMobTypeDefinition("mountain_goat"))).toBeCloseTo(3 / 9);
    expect(getMobSpawnShare(getMobTypeDefinition("penguin"))).toBeCloseTo(3 / 9);
    expect(getMobSpawnShare(getMobTypeDefinition("camel"))).toBeCloseTo(2 / 8);
    for (const light of ["darkness", "daylight"] as const) {
      // On ordinary ground the shares of everything that spawns there add up
      const total = filterMobsSpawningOnTerrain(listAmbientSpawnPool(light), null)
        .map(getMobSpawnShare)
        .reduce((sum, share) => sum + share, 0);
      expect(total).toBeCloseTo(1);
    }
  });

  test("the weighted pick walks the candidates' weights", () => {
    // Ordinary ground by day: deer (2), rabbit (3), bear (1)
    const pool = filterMobsSpawningOnTerrain(listAmbientSpawnPool("daylight"), null);
    expect(pickWeightedMobType(pool, () => 0)?.mob_type_id).toBe("deer");
    expect(pickWeightedMobType(pool, () => 0.33)?.mob_type_id).toBe("deer");
    expect(pickWeightedMobType(pool, () => 0.34)?.mob_type_id).toBe("rabbit");
    expect(pickWeightedMobType(pool, () => 0.83)?.mob_type_id).toBe("rabbit");
    expect(pickWeightedMobType(pool, () => 0.84)?.mob_type_id).toBe("bear");
    expect(pickWeightedMobType(pool, () => 0.999999)?.mob_type_id).toBe("bear");
    expect(pickWeightedMobType([], () => 0)).toBeNull();
    expect(pickWeightedMobType([getMobTypeDefinition("evil_wizard")], () => 0)).toBeNull();
  });

  test("mobs are counted, and capped, per temperament", () => {
    expect(MOB_POPULATION_CAPS).toEqual({
      hostile: MAX_HOSTILE_MOBS_PER_WORLD,
      passive: MAX_PASSIVE_MOBS_PER_WORLD,
    });
    expect(
      countMobsByTemperament([
        { mob_type_id: "slime" },
        { mob_type_id: "evil_wizard" },
        { mob_type_id: "deer" },
      ]),
    ).toEqual({ hostile: 2, passive: 1 });
  });

  test("a type with its own cap runs out of room before its temperament does", () => {
    const bear = getMobTypeDefinition("bear");
    const deer = getMobTypeDefinition("deer");
    expect(bear.max_per_world).toBe(BEAR_MAX_PER_WORLD);
    const bears = Array.from({ length: BEAR_MAX_PER_WORLD }, () => ({ mob_type_id: "bear" as const }));
    expect(countMobsOfType([...bears, { mob_type_id: "deer" }], "bear")).toBe(BEAR_MAX_PER_WORLD);
    expect(hasMobPopulationRoom(bear, bears.slice(1))).toBeTrue();
    expect(hasMobPopulationRoom(bear, bears)).toBeFalse();
    // ... while there is still plenty of hostile room, and room for animals
    expect(BEAR_MAX_PER_WORLD).toBeLessThan(MAX_HOSTILE_MOBS_PER_WORLD);
    expect(hasMobPopulationRoom(getMobTypeDefinition("slime"), bears)).toBeTrue();
    expect(hasMobPopulationRoom(deer, bears)).toBeTrue();
    // A full house of monsters leaves no room for a bear either
    const monsters = Array.from({ length: MAX_HOSTILE_MOBS_PER_WORLD }, () => ({
      mob_type_id: "slime" as const,
    }));
    expect(hasMobPopulationRoom(bear, monsters)).toBeFalse();
    expect(hasMobPopulationRoom(deer, monsters)).toBeTrue();
  });

  test("standard lets every mob in, peaceful only the animals, no-mobs nothing", () => {
    expect(Object.keys(MOB_SPAWNING_TEMPERAMENTS).sort()).toEqual([...MOB_SPAWNING_SETTINGS].sort());
    expect(isMobTemperamentAllowed("standard", "hostile")).toBeTrue();
    expect(isMobTemperamentAllowed("standard", "passive")).toBeTrue();
    expect(isMobTemperamentAllowed("peaceful", "hostile")).toBeFalse();
    expect(isMobTemperamentAllowed("peaceful", "passive")).toBeTrue();
    expect(isMobTemperamentAllowed("no-mobs", "hostile")).toBeFalse();
    expect(isMobTemperamentAllowed("no-mobs", "passive")).toBeFalse();
    expect(allowsAnyMobs("standard")).toBeTrue();
    expect(allowsAnyMobs("peaceful")).toBeTrue();
    expect(allowsAnyMobs("no-mobs")).toBeFalse();
  });
});
