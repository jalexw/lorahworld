import { describe, expect, test } from "bun:test";
import {
  BUILDING_SETTINGS,
  DUNGEON_PORTALS_SETTINGS,
  INVENTORY_ON_DEATH_SETTINGS,
  MOB_DESPAWNING_SETTINGS,
  PVP_SETTINGS,
} from "@lorahworld/common/WorldDefinition";
import { MOB_DESPAWNING_LABELS } from "./mob-despawning-labels";
import { INVENTORY_ON_DEATH_LABELS } from "./inventory-on-death-labels";
import { DUNGEON_PORTALS_LABELS } from "./dungeon-portals-labels";
import { BUILDING_LABELS } from "./building-labels";
import { PVP_LABELS } from "./pvp-labels";

describe("world setting labels", () => {
  test("every mob despawning setting is named once, and no two share a name", () => {
    expect(Object.keys(MOB_DESPAWNING_LABELS).sort()).toEqual(
      [...MOB_DESPAWNING_SETTINGS].sort(),
    );
    const labels = MOB_DESPAWNING_SETTINGS.map(
      (setting) => MOB_DESPAWNING_LABELS[setting].label,
    );
    expect(new Set(labels).size).toBe(labels.length);
  });

  test("every inventory-on-death rule is named once, and no two share a name", () => {
    expect(Object.keys(INVENTORY_ON_DEATH_LABELS).sort()).toEqual(
      [...INVENTORY_ON_DEATH_SETTINGS].sort(),
    );
    const labels = INVENTORY_ON_DEATH_SETTINGS.map(
      (setting) => INVENTORY_ON_DEATH_LABELS[setting].label,
    );
    expect(new Set(labels).size).toBe(labels.length);
  });

  test("every dungeon portal setting is named once, and no two share a name", () => {
    expect(Object.keys(DUNGEON_PORTALS_LABELS).sort()).toEqual(
      [...DUNGEON_PORTALS_SETTINGS].sort(),
    );
    const labels = DUNGEON_PORTALS_SETTINGS.map(
      (setting) => DUNGEON_PORTALS_LABELS[setting].label,
    );
    expect(new Set(labels).size).toBe(labels.length);
  });

  test("every building setting is named once, and no two share a name", () => {
    expect(Object.keys(BUILDING_LABELS).sort()).toEqual([...BUILDING_SETTINGS].sort());
    const labels = BUILDING_SETTINGS.map((setting) => BUILDING_LABELS[setting].label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  test("every PvP setting is named once, and no two share a name", () => {
    expect(Object.keys(PVP_LABELS).sort()).toEqual([...PVP_SETTINGS].sort());
    const labels = PVP_SETTINGS.map((setting) => PVP_LABELS[setting].label);
    expect(new Set(labels).size).toBe(labels.length);
  });
});
