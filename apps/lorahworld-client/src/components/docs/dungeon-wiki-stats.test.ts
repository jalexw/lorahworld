import { describe, expect, test } from "bun:test";
import {
  CATACOMBS,
  OLD_CRYPT,
  getDungeonTypeDefinition,
  listDungeonTypeDefinitions,
  parseDungeonMap,
  resolveDungeonLayout,
  type IFixedDungeonLayoutSpec,
} from "@lorahworld/common/Dungeons";
import {
  buildDungeonWikiStats,
  describeDungeonMonster,
  dungeonRiftShare,
  dungeonWikiAnchorId,
  listDungeonMonsters,
} from "./dungeon-wiki-stats";
import { assignDungeonMonsterLetters, renderDungeonMapText } from "./dungeon-map-text";

describe("dungeon wiki stats", () => {
  test("a hand-drawn dungeon counts its monsters exactly", () => {
    const layout = parseDungeonMap(OLD_CRYPT.layout as IFixedDungeonLayoutSpec);
    const monsters = listDungeonMonsters(OLD_CRYPT);
    expect(monsters.reduce((sum, entry) => sum + (entry.count ?? 0), 0)).toBe(layout.monsters.length);
    expect(monsters.every((entry) => entry.share === null)).toBe(true);
    expect(buildDungeonWikiStats(OLD_CRYPT).find((stat) => stat.label === "Monsters")?.value).toBe(
      String(layout.monsters.length),
    );
  });

  test("a rolled dungeon quotes its roster's shares, boss first", () => {
    const [boss, ...roster] = listDungeonMonsters(CATACOMBS);
    expect(boss).toMatchObject({ mob_type_id: "evil_wizard", boss: true });
    expect(describeDungeonMonster(boss!)).toBe("Evil Wizard (boss)");
    expect(roster.reduce((sum, entry) => sum + (entry.share ?? 0), 0)).toBeCloseTo(1);
    expect(buildDungeonWikiStats(CATACOMBS).find((stat) => stat.label === "Size")?.value).toBe(
      "48 × 48 blocks",
    );
  });

  test("the rifts' shares add up, and every dungeon has its own anchor", () => {
    const definitions = listDungeonTypeDefinitions();
    // Among the dungeons open to everyone, the shares make every rift
    const open = definitions.filter((definition) => !definition.portal_unlock);
    expect(open.reduce((sum, definition) => sum + dungeonRiftShare(definition), 0)).toBeCloseTo(1);
    expect(new Set(definitions.map((definition) => dungeonWikiAnchorId(definition.dungeon_type_id))).size).toBe(
      definitions.length,
    );
  });

  test("the Demon King's Castle says it opens only to a player who has cleared every other dungeon", () => {
    const castle = getDungeonTypeDefinition("demon_castle");
    const stats = buildDungeonWikiStats(castle);
    const opensTo = stats.find((stat) => stat.label === "Opens to");
    expect(String(opensTo?.value)).toContain("The Old Crypt");
    expect(String(opensTo?.value)).toContain("The Golem Forge");
    // Its share is among every dungeon, as for a player it is open to
    const total = listDungeonTypeDefinitions().reduce((sum, definition) => sum + definition.portal_weight, 0);
    expect(dungeonRiftShare(castle)).toBeCloseTo(castle.portal_weight / total);
    expect(buildDungeonWikiStats(getDungeonTypeDefinition("barrow")).some((stat) => stat.label === "Opens to")).toBe(false);
  });

  test("the map text is the layout, with the entry, the exit and a letter per monster", () => {
    const layout = resolveDungeonLayout("old_crypt", 0);
    const map = renderDungeonMapText(layout);
    expect(map.rows).toHaveLength(layout.depth);
    expect(map.rows.every((row) => row.length === layout.width)).toBe(true);
    const text = map.rows.join("\n");
    expect(text).toContain("S");
    expect(text.split("E")).toHaveLength(2);
    expect(map.legend.map((entry) => entry.label).sort()).toEqual(
      ["Evil Wizard", "Goblin", "Imp", "Slime"],
    );
  });

  test("every kind of monster on a map gets a letter of its own, never a brazier's", () => {
    const letters = assignDungeonMonsterLetters(["skeleton", "slime", "stone_golem", "cave_spider", "skeleton"]);
    expect([...letters.entries()]).toEqual([
      ["skeleton", "s"],
      ["slime", "l"],
      ["stone_golem", "g"],
      ["cave_spider", "p"],
    ]);
    for (const definition of listDungeonTypeDefinitions()) {
      const map = renderDungeonMapText(resolveDungeonLayout(definition.dungeon_type_id, 0));
      const used = map.legend.map((entry) => entry.letter);
      expect(new Set(used).size).toBe(used.length);
      expect(used).not.toContain("c");
    }
  });

  test("a dungeon names the block its walls are built of", () => {
    const walls = (id: Parameters<typeof resolveDungeonLayout>[0]) =>
      buildDungeonWikiStats(listDungeonTypeDefinitions().find((d) => d.dungeon_type_id === id)!).find(
        (stat) => stat.label === "Walls",
      )?.value;
    expect(walls("old_crypt")).toBe("Dungeon Wall, 4 blocks high");
    expect(walls("golem_forge")).toBe("Forge Basalt, 6 blocks high");
    expect(walls("spider_warren")).toBe("Webbed Rock, 3 blocks high");
  });
});
