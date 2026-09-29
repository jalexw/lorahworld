import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createMobVariantIdSchema,
  getDefaultMobVariant,
  getMobVariantShare,
  listMobVariants,
  MOB_VARIANT_ID_PATTERN,
  resolveMobVariant,
  rollMobVariantId,
} from "./mob-variants";
import { getWeightedShare, pickWeighted } from "./weighted-pick";
import { getMobTypeDefinition, listMobTypeDefinitions } from "./MobType";
import { RABBIT_VARIANTS } from "./animal-mob-types";
import { BEAR_VARIANTS } from "./bear-mob-type";
import { createSpawnedMob } from "@/GameState/simulation/create-spawned-mob";
import { serverMobStateSchema } from "./ServerMobState";

const rabbit = getMobTypeDefinition("rabbit");
const bear = getMobTypeDefinition("bear");
const deer = getMobTypeDefinition("deer");

describe("mob variants", () => {
  test("rabbits and bears come in coats; the rest look one way", () => {
    expect(listMobVariants(rabbit)).toEqual(RABBIT_VARIANTS);
    expect(listMobVariants(bear)).toEqual(BEAR_VARIANTS);
    expect(listMobVariants(deer)).toEqual([]);
    expect(getDefaultMobVariant(deer)).toBeNull();
    expect(getDefaultMobVariant(rabbit)?.variant_id).toBe("brown");
    expect(getDefaultMobVariant(bear)?.variant_id).toBe("brown");
  });

  test("every variant in the registry is well formed and unique within its type", () => {
    for (const definition of listMobTypeDefinitions()) {
      const variants = listMobVariants(definition);
      const variantIds = variants.map((variant) => variant.variant_id);
      expect(new Set(variantIds).size).toBe(variantIds.length);
      for (const variant of variants) {
        expect(variant.variant_id).toMatch(MOB_VARIANT_ID_PATTERN);
        expect(variant.display_name.length).toBeGreaterThan(0);
        expect(variant.spawn_weight).toBeGreaterThan(0);
      }
      if (variants.length > 0) {
        const total = variants
          .map((variant) => getMobVariantShare(definition, variant))
          .reduce((sum, share) => sum + share, 0);
        expect(total).toBeCloseTo(1);
      }
    }
  });

  test("a missing or unknown variant id resolves to the type's default", () => {
    expect(resolveMobVariant(rabbit, "white")?.display_name).toBe("White");
    expect(resolveMobVariant(rabbit, undefined)?.variant_id).toBe("brown");
    expect(resolveMobVariant(rabbit, "tartan")?.variant_id).toBe("brown");
    // A bear's coat is not a rabbit's
    expect(resolveMobVariant(bear, "grey")?.variant_id).toBe("brown");
    expect(resolveMobVariant(deer, "brown")).toBeNull();
  });

  test("a fresh mob rolls its variant by weight", () => {
    // Rabbit weights: brown 6, grey 3, black 1, white 1 (11 in all)
    expect(rollMobVariantId(rabbit, () => 0)).toBe("brown");
    expect(rollMobVariantId(rabbit, () => 6.5 / 11)).toBe("grey");
    expect(rollMobVariantId(rabbit, () => 9.5 / 11)).toBe("black");
    expect(rollMobVariantId(rabbit, () => 0.999999)).toBe("white");
    expect(rollMobVariantId(deer, () => 0.5)).toBeUndefined();
    expect(getMobVariantShare(rabbit, RABBIT_VARIANTS[0])).toBeCloseTo(6 / 11);
  });

  test("a spawned mob wears its rolled variant, and only a type with variants carries one", () => {
    const white = createSpawnedMob({
      definition: rabbit,
      position: [1, 2, 3],
      facing_yaw: 0.5,
      server_tick: 7,
      roll: () => 0.999999,
    });
    expect(white.variant_id).toBe("white");
    expect(white.health).toBe(rabbit.max_health);
    expect(white.wander_yaw).toBe(0.5);
    expect(white.next_wander_tick).toBe(7);
    expect(serverMobStateSchema.safeParse(white).success).toBeTrue();

    const plain = createSpawnedMob({
      definition: deer,
      position: [0, 0, 0],
      facing_yaw: 0,
      server_tick: 0,
    });
    expect("variant_id" in plain).toBeFalse();
    expect(serverMobStateSchema.safeParse(plain).success).toBeTrue();
  });

  test("variant ids are checked for shape on the wire", () => {
    const schema = createMobVariantIdSchema(z);
    expect(schema.safeParse("cinnamon").success).toBeTrue();
    expect(schema.safeParse("Cinnamon").success).toBeFalse();
    expect(schema.safeParse("").success).toBeFalse();
    expect(schema.safeParse("x".repeat(33)).success).toBeFalse();
  });
});

describe("weighted pick", () => {
  const entries = [
    { name: "a", spawn_weight: 1 },
    { name: "none", spawn_weight: 0 },
    { name: "b", spawn_weight: 3 },
  ];

  test("walks the weights, skipping entries that weigh nothing", () => {
    expect(pickWeighted(entries, () => 0)?.name).toBe("a");
    expect(pickWeighted(entries, () => 0.24)?.name).toBe("a");
    expect(pickWeighted(entries, () => 0.26)?.name).toBe("b");
    expect(pickWeighted(entries, () => 0.999999)?.name).toBe("b");
    expect(pickWeighted([], () => 0)).toBeNull();
    expect(pickWeighted([{ spawn_weight: 0 }], () => 0)).toBeNull();
  });

  test("shares are each entry's part of the whole", () => {
    expect(getWeightedShare(entries[0]!, entries)).toBeCloseTo(1 / 4);
    expect(getWeightedShare(entries[1]!, entries)).toBe(0);
    expect(getWeightedShare(entries[2]!, entries)).toBeCloseTo(3 / 4);
    expect(getWeightedShare({ spawn_weight: 1 }, [])).toBe(0);
  });
});
