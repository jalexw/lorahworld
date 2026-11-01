import { describe, expect, test } from "bun:test";
import { createDefaultPlayerStats } from "@/PlayerStats/PlayerStatsSchema";
import { PLAYER_STAT_MAX_VALUE } from "@/PlayerStats/player-stat-registry";
import { applyEquipmentStatBonuses, getEquipmentStatBonuses } from "./equipment-stat-bonuses";
import { listWearableItemTypes } from "./wearables";
import { createStarterLoadout } from "./starter-outfit";

const FULL_IRON = {
  head: { item_type_id: "iron_helmet" },
  torso: { item_type_id: "iron_cuirass" },
  legs: { item_type_id: "iron_greaves" },
  feet: { item_type_id: "iron_boots" },
} as const;

describe("equipment stat bonuses", () => {
  test("clothes raise nothing", () => {
    expect(getEquipmentStatBonuses(createStarterLoadout(null))).toEqual({});
    expect(getEquipmentStatBonuses(null)).toEqual({});
    const stats = createDefaultPlayerStats();
    expect(applyEquipmentStatBonuses(stats, createStarterLoadout(null))).toBe(stats);
  });

  test("each piece of iron armour raises Defense, and a full set adds them up", () => {
    for (const [slot, worn] of Object.entries(FULL_IRON)) {
      expect(getEquipmentStatBonuses({ [slot]: worn }).defense).toBeGreaterThan(0);
    }
    expect(getEquipmentStatBonuses(FULL_IRON)).toEqual({ defense: 8 });
  });

  test("the bonuses are added to a copy of the stat block, clamped to the stats' range", () => {
    const stats = createDefaultPlayerStats();
    const boosted = applyEquipmentStatBonuses(stats, FULL_IRON);
    expect(boosted.defense).toBe(stats.defense + 8);
    expect(boosted.attack).toBe(stats.attack);
    expect(stats.defense).toBe(createDefaultPlayerStats().defense);
    expect(applyEquipmentStatBonuses({ ...stats, defense: PLAYER_STAT_MAX_VALUE }, FULL_IRON).defense).toBe(
      PLAYER_STAT_MAX_VALUE,
    );
  });

  test("only wearables carry bonuses, and every bonus raises a stat", () => {
    for (const definition of listWearableItemTypes()) {
      for (const bonus of Object.values(definition.wearable?.stat_bonuses ?? {})) {
        expect(bonus).toBeGreaterThan(0);
      }
    }
  });
});
