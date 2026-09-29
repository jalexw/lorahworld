import { describe, expect, test } from "bun:test";
import {
  allowsAnyMobs,
  countMobsByTemperament,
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

const ids = (pool: readonly { mob_type_id: string }[]): string[] =>
  pool.map((definition) => definition.mob_type_id).sort();

describe("mob spawn pool", () => {
  test("the dark brings out the monsters, the daylight the animals", () => {
    expect(getMobSpawnLight(true)).toBe("darkness");
    expect(getMobSpawnLight(false)).toBe("daylight");
    // The evil wizard has no spawn weight: it only guards its totems
    expect(ids(listAmbientSpawnPool("darkness"))).toEqual(["goblin", "imp", "slime"]);
    expect(ids(listAmbientSpawnPool("daylight"))).toEqual(["deer", "rabbit"]);
    for (const definition of listAmbientSpawnPool("darkness")) {
      expect(definition.temperament).toBe("hostile");
    }
    for (const definition of listAmbientSpawnPool("daylight")) {
      expect(definition.temperament).toBe("passive");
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
      // It flees faster than it wanders
      expect(definition.move_speed).toBeGreaterThan(definition.wander_speed);
    }
  });

  test("spawn shares split each light's pool by weight", () => {
    expect(getMobSpawnShare(getMobTypeDefinition("slime"))).toBeCloseTo(7 / 14);
    expect(getMobSpawnShare(getMobTypeDefinition("imp"))).toBeCloseTo(3 / 14);
    expect(getMobSpawnShare(getMobTypeDefinition("goblin"))).toBeCloseTo(4 / 14);
    expect(getMobSpawnShare(getMobTypeDefinition("deer"))).toBeCloseTo(2 / 5);
    expect(getMobSpawnShare(getMobTypeDefinition("rabbit"))).toBeCloseTo(3 / 5);
    expect(getMobSpawnShare(getMobTypeDefinition("evil_wizard"))).toBe(0);
    for (const light of ["darkness", "daylight"] as const) {
      const total = listAmbientSpawnPool(light)
        .map(getMobSpawnShare)
        .reduce((sum, share) => sum + share, 0);
      expect(total).toBeCloseTo(1);
    }
  });

  test("the weighted pick walks the candidates' weights", () => {
    const pool = listAmbientSpawnPool("daylight"); // deer (2), rabbit (3)
    expect(pickWeightedMobType(pool, () => 0)?.mob_type_id).toBe("deer");
    expect(pickWeightedMobType(pool, () => 0.39)?.mob_type_id).toBe("deer");
    expect(pickWeightedMobType(pool, () => 0.41)?.mob_type_id).toBe("rabbit");
    expect(pickWeightedMobType(pool, () => 0.999999)?.mob_type_id).toBe("rabbit");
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
