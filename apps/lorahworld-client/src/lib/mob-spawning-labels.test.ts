import { describe, expect, test } from "bun:test";
import { MOB_SPAWNING_SETTINGS } from "@lorahworld/common/WorldDefinition";
import { getMobSpawningLabel, MOB_SPAWNING_LABELS } from "./mob-spawning-labels";

describe("mob spawning labels", () => {
  test("every setting is named once, and no two share a name", () => {
    expect(Object.keys(MOB_SPAWNING_LABELS).sort()).toEqual([...MOB_SPAWNING_SETTINGS].sort());
    const labels = MOB_SPAWNING_SETTINGS.map((setting) => getMobSpawningLabel(setting).label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(getMobSpawningLabel("no-mobs").label).toBe("No mobs");
  });
});
