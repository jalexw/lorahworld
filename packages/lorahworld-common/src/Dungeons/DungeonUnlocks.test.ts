import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createClearedDungeonsSchema,
  describeRiftUnlockProgress,
  dungeonTypeIds,
  dungeonsLeftToClearForRift,
  dungeonsToClearForRift,
  getDungeonTypeDefinition,
  isRiftDungeonUnlocked,
  listDungeonTypeDefinitions,
  listRiftDungeonTypesUnlockedFor,
  normalizeClearedDungeons,
  rollRiftDungeonType,
  withClearedDungeon,
  type DungeonTypeId,
} from ".";

const CASTLE = getDungeonTypeDefinition("demon_castle");
const OTHERS: DungeonTypeId[] = dungeonTypeIds.filter((id) => id !== "demon_castle");

describe("which dungeons a rift opens to", () => {
  test("the Demon King's Castle asks for every other dungeon a rift leads to; the rest ask for nothing", () => {
    expect(dungeonsToClearForRift(CASTLE)).toEqual(OTHERS);
    for (const id of OTHERS) {
      expect(dungeonsToClearForRift(getDungeonTypeDefinition(id))).toEqual([]);
    }
    // Whatever unlocks is still a rift's to lead to, and asks for something
    for (const definition of listDungeonTypeDefinitions().filter((entry) => entry.portal_unlock)) {
      expect(definition.portal_weight).toBeGreaterThan(0);
      expect(dungeonsToClearForRift(definition).length).toBeGreaterThan(0);
    }
  });

  test("open the castle only to a player who has cleared all of them", () => {
    expect(isRiftDungeonUnlocked(CASTLE, [])).toBe(false);
    expect(isRiftDungeonUnlocked(CASTLE, OTHERS.slice(1))).toBe(false);
    expect(dungeonsLeftToClearForRift(CASTLE, OTHERS.slice(1))).toEqual([OTHERS[0]!]);
    expect(isRiftDungeonUnlocked(CASTLE, OTHERS)).toBe(true);
    expect(listRiftDungeonTypesUnlockedFor([]).map((entry) => entry.dungeon_type_id)).toEqual(OTHERS);
    expect(listRiftDungeonTypesUnlockedFor(OTHERS).map((entry) => entry.dungeon_type_id)).toEqual([...dungeonTypeIds]);
  });

  test("never roll the castle for a player short of one, and roll it for one who has them all", () => {
    for (let i = 0; i < 200; i++) {
      expect(rollRiftDungeonType(OTHERS.slice(0, -1), i / 200).dungeon_type_id).not.toBe("demon_castle");
    }
    // The castle is last in the registry: the top of the roll lands on it
    expect(rollRiftDungeonType(OTHERS, 0.9999).dungeon_type_id).toBe("demon_castle");
    expect(rollRiftDungeonType([], 0.9999).dungeon_type_id).toBe(OTHERS.at(-1)!);
  });

  test("tell a player how far they have come", () => {
    const [line] = describeRiftUnlockProgress(["old_crypt", "barrow"]);
    expect(line).toContain(`2 of ${OTHERS.length}`);
    expect(line).toContain("The Catacombs");
    expect(line).toContain(CASTLE.display_name);
    expect(describeRiftUnlockProgress(OTHERS)[0]).toContain("Every stronghold has fallen");
    // Once the castle itself has fallen there is nothing left to unlock
    expect(describeRiftUnlockProgress([...OTHERS, "demon_castle"])).toEqual([]);
  });
});

describe("a character's cleared dungeons", () => {
  test("are kept in registry order, once each, dropping ids no longer known", () => {
    expect(normalizeClearedDungeons(["barrow", "old_crypt", "barrow", "sunken_temple", 7])).toEqual([
      "old_crypt",
      "barrow",
    ]);
    expect(withClearedDungeon(["barrow"], "old_crypt")).toEqual(["old_crypt", "barrow"]);
    expect(withClearedDungeon(["barrow"], "barrow")).toEqual(["barrow"]);
    const schema = createClearedDungeonsSchema(z);
    expect(schema.parse(["catacombs", "gone"])).toEqual(["catacombs"]);
    expect(schema.safeParse("catacombs").success).toBe(false);
  });
});
