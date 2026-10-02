import { describe, expect, test } from "bun:test";
import {
  CATACOMBS,
  OLD_CRYPT,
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
import { renderDungeonMapText } from "./dungeon-map-text";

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
    expect(definitions.reduce((sum, definition) => sum + dungeonRiftShare(definition), 0)).toBeCloseTo(1);
    expect(new Set(definitions.map((definition) => dungeonWikiAnchorId(definition.dungeon_type_id))).size).toBe(
      definitions.length,
    );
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
});
