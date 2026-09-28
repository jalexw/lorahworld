import { describe, expect, test } from "bun:test";
import { z } from "zod";
import { createEmptySkillModifierTotals } from "@/SkillTrees";
import {
  MIN_DAMAGE_TAKEN_MULTIPLIER,
  NEUTRAL_BODY_MODIFIERS,
  bodyModifiersFromTotals,
  resolveBodyModifiers,
  PLAYER_STATS,
  PLAYER_STAT_BASE_VALUE,
  PLAYER_STAT_MAX_VALUE,
  PLAYER_STAT_MIN_VALUE,
  clampPlayerStatValue,
  createDefaultPlayerStats,
  createPlayerStatsSchema,
  getMovementSpeedMultiplier,
  getPlayerStatRatio,
  isPlayerStatId,
  listPlayerStatDefinitions,
  mitigateDamageByDefense,
  playerStatIds,
  scaleMaxHealth,
  scaleMaxStamina,
  scaleMeleeDamage,
  scaleSpellDamage,
  scaleSpellHealing,
  type PlayerStats,
} from "./index";

describe("Player stat registry", () => {
  test("every registered stat is keyed by its own id", () => {
    for (const stat_id of playerStatIds) {
      expect(PLAYER_STATS[stat_id]!.stat_id).toBe(stat_id);
      expect(PLAYER_STATS[stat_id]!.display_name.length).toBeGreaterThan(0);
      expect(PLAYER_STATS[stat_id]!.description.length).toBeGreaterThan(0);
    }
  });

  test("listPlayerStatDefinitions returns one definition per stat id", () => {
    expect(listPlayerStatDefinitions().map((d) => d.stat_id)).toEqual([
      ...playerStatIds,
    ]);
  });

  test("the nine starting stats exist", () => {
    for (const stat_id of [
      "attack",
      "defense",
      "speed",
      "stamina",
      "fire_magic",
      "water_magic",
      "wind_magic",
      "earth_magic",
      "life_magic",
    ]) {
      expect(isPlayerStatId(stat_id)).toBeTrue();
    }
    expect(isPlayerStatId("luck")).toBeFalse();
    expect(isPlayerStatId(null)).toBeFalse();
  });

  test("base values sit inside the accepted range", () => {
    for (const definition of listPlayerStatDefinitions()) {
      expect(definition.base_value).toBeGreaterThanOrEqual(PLAYER_STAT_MIN_VALUE);
      expect(definition.base_value).toBeLessThanOrEqual(PLAYER_STAT_MAX_VALUE);
    }
  });
});

describe("Player stats schema", () => {
  const schema = createPlayerStatsSchema(z);

  test("the default stat block validates and has every stat at its base", () => {
    const stats: PlayerStats = createDefaultPlayerStats();
    expect(schema.safeParse(stats).success).toBeTrue();
    for (const stat_id of playerStatIds) {
      expect(stats[stat_id]).toBe(PLAYER_STATS[stat_id]!.base_value);
    }
  });

  test("a missing or unknown stat is rejected", () => {
    const { attack: _attack, ...missing } = createDefaultPlayerStats();
    expect(schema.safeParse(missing).success).toBeFalse();
    expect(
      schema.safeParse({ ...createDefaultPlayerStats(), luck: 5 }).success,
    ).toBeFalse();
  });

  test("out-of-range values are rejected by the schema and fixed by the clamp", () => {
    expect(
      schema.safeParse({ ...createDefaultPlayerStats(), attack: 0 }).success,
    ).toBeFalse();
    expect(
      schema.safeParse({
        ...createDefaultPlayerStats(),
        attack: PLAYER_STAT_MAX_VALUE + 1,
      }).success,
    ).toBeFalse();
    expect(clampPlayerStatValue(0)).toBe(PLAYER_STAT_MIN_VALUE);
    expect(clampPlayerStatValue(PLAYER_STAT_MAX_VALUE + 50)).toBe(
      PLAYER_STAT_MAX_VALUE,
    );
    expect(clampPlayerStatValue(Number.NaN)).toBe(PLAYER_STAT_MIN_VALUE);
    expect(clampPlayerStatValue(42)).toBe(42);
  });
});

describe("Stat modifiers", () => {
  const base: PlayerStats = createDefaultPlayerStats();

  test("a fresh character is a no-op for every formula", () => {
    expect(scaleMeleeDamage(10, base)).toBe(10);
    expect(scaleSpellDamage(25, base, "fire_magic")).toBe(25);
    expect(scaleSpellDamage(25, base, "water_magic")).toBe(25);
    expect(scaleSpellDamage(25, base, "wind_magic")).toBe(25);
    expect(scaleSpellDamage(25, base, "earth_magic")).toBe(25);
    expect(scaleSpellHealing(20, base, "life_magic")).toBe(20);
    expect(mitigateDamageByDefense(8, base)).toBe(8);
    expect(getMovementSpeedMultiplier(base)).toBe(1);
    expect(scaleMaxHealth(100, base)).toBe(100);
    expect(scaleMaxStamina(100, base)).toBe(100);
  });

  test("doubling a stat doubles (or halves) what it governs", () => {
    const doubled: PlayerStats = {
      ...base,
      attack: PLAYER_STAT_BASE_VALUE * 2,
      defense: PLAYER_STAT_BASE_VALUE * 2,
      speed: PLAYER_STAT_BASE_VALUE * 2,
      stamina: PLAYER_STAT_BASE_VALUE * 2,
      fire_magic: PLAYER_STAT_BASE_VALUE * 2,
      earth_magic: PLAYER_STAT_BASE_VALUE * 2,
      life_magic: PLAYER_STAT_BASE_VALUE * 2,
    };
    expect(scaleMeleeDamage(10, doubled)).toBe(20);
    expect(scaleSpellDamage(25, doubled, "fire_magic")).toBe(50);
    expect(scaleSpellDamage(25, doubled, "earth_magic")).toBe(50);
    // water and wind magic were left at base, so their spells are unchanged
    expect(scaleSpellDamage(25, doubled, "water_magic")).toBe(25);
    expect(scaleSpellDamage(25, doubled, "wind_magic")).toBe(25);
    expect(scaleSpellHealing(20, doubled, "life_magic")).toBe(40);
    // healing scales by the governing stat handed in, whichever it is
    expect(scaleSpellHealing(20, doubled, "wind_magic")).toBe(20);
    expect(mitigateDamageByDefense(8, doubled)).toBe(4);
    expect(getMovementSpeedMultiplier(doubled)).toBe(2);
    expect(scaleMaxHealth(100, doubled)).toBe(200);
    expect(scaleMaxStamina(100, doubled)).toBe(200);
  });

  test("a stat below its base weakens what it governs", () => {
    const weak: PlayerStats = {
      ...base,
      attack: PLAYER_STAT_BASE_VALUE / 2,
      defense: PLAYER_STAT_BASE_VALUE / 2,
      life_magic: PLAYER_STAT_BASE_VALUE / 2,
    };
    expect(scaleMeleeDamage(10, weak)).toBe(5);
    expect(scaleSpellHealing(20, weak, "life_magic")).toBe(10);
    expect(mitigateDamageByDefense(8, weak)).toBe(16);
  });

  test("the ratio never degenerates on a bad value", () => {
    expect(getPlayerStatRatio({ ...base, defense: 0 }, "defense")).toBe(
      PLAYER_STAT_MIN_VALUE / PLAYER_STAT_BASE_VALUE,
    );
    expect(getPlayerStatRatio({ ...base, speed: Number.NaN }, "speed")).toBe(1);
  });
});

describe("Body modifiers", () => {
  test("nothing learned is neutral", () => {
    expect(resolveBodyModifiers(null)).toEqual(NEUTRAL_BODY_MODIFIERS);
  });

  test("the stamina tree's passives add up across the body", () => {
    const body = resolveBodyModifiers({
      stamina: {
        experience: 5000,
        ranks: { endurance: 3, marathoner: 2, vigor: 3, unbreakable: 1, hearty_appetite: 2, hardy: 2 },
      },
    });
    expect(body.sprint_stamina_multiplier).toBeCloseTo(1.6);
    expect(body.max_health_multiplier).toBeCloseTo(1.25);
    expect(body.food_healing_multiplier).toBeCloseTo(1.5);
    expect(body.damage_taken_multiplier).toBeCloseTo(0.9);
  });

  test("a hit never shrinks below the damage floor", () => {
    expect(
      bodyModifiersFromTotals({ ...createEmptySkillModifierTotals(), damage_reduction: 5 })
        .damage_taken_multiplier,
    ).toBe(MIN_DAMAGE_TAKEN_MULTIPLIER);
  });
});
