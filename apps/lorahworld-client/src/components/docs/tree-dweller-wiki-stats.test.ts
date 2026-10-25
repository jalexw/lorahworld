import { describe, expect, test } from "bun:test";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { TREE_KINDS, TREE_KIND_DEFINITIONS } from "@lorahworld/common/ChunkTerrainGenerator";
import { buildItemWikiStats } from "./item-wiki-stats";
import { buildWildInTreesWikiStats, listTreesCarryingBlock } from "./tree-dweller-wiki-stats";
import { buildNestRoostWikiStats } from "./nest-wiki-stats";
import { ROOST_SEARCH_RADIUS } from "@/game/world/birds/flocks/flock-tracker";

describe("blocks found wild in trees", () => {
  test("the bird's nest quotes every tree kind that carries one, from the tree registry", () => {
    const kinds = TREE_KINDS.filter((kind) => (TREE_KIND_DEFINITIONS[kind].bird_nest_chance ?? 0) > 0);
    expect(listTreesCarryingBlock("BIRD_NEST").map(({ definition }) => definition.kind)).toEqual(kinds);
    const [row] = buildWildInTreesWikiStats("BIRD_NEST");
    expect(row?.label).toBe("Found wild");
    for (const kind of kinds) {
      const definition = TREE_KIND_DEFINITIONS[kind];
      expect(row?.value).toContain(`${definition.display_name} ${(definition.bird_nest_chance ?? 0) * 100}%`);
    }
    expect(row?.hint).toContain("bough");
  });

  test("shows on the nest's and the hive's item entries, and nowhere else", () => {
    const nest = buildItemWikiStats(getItemTypeDefinition("bird_nest"));
    expect(nest.find((stat) => stat.label === "Found wild")).toBeDefined();
    expect(nest.find((stat) => stat.label === "Shape")?.value).toBe("Nest");
    const hive = buildItemWikiStats(getItemTypeDefinition("bee_hive"));
    expect(hive.find((stat) => stat.label === "Found wild")?.value).toContain("Oak");
    expect(buildWildInTreesWikiStats("STONE")).toEqual([]);
  });

  test("the nest names the birds that come home to it at dusk", () => {
    const nest = buildItemWikiStats(getItemTypeDefinition("bird_nest"));
    const roosting = nest.find((stat) => stat.label === "Roosting birds");
    expect(roosting?.value).toBe("Songbird and Crow");
    expect(roosting?.hint).toContain(`${ROOST_SEARCH_RADIUS} units`);
    expect(buildNestRoostWikiStats("BEE_HIVE")).toEqual([]);
  });
});
