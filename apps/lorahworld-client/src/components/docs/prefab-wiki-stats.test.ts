import { describe, expect, test } from "bun:test";
import { getPrefabDefinition, listPrefabDefinitions } from "@lorahworld/common/Prefabs";
import { buildPrefabWikiStats, countPrefabBlocks, prefabWikiAnchorId } from "./prefab-wiki-stats";

describe("prefab wiki stats", () => {
  test("give every prefab a size, a block count and an anchor", () => {
    for (const prefab of listPrefabDefinitions()) {
      const stats = buildPrefabWikiStats(prefab);
      expect(stats.map((stat) => stat.label)).toContain(prefab.seeded ? "Typical size" : "Size");
      expect(countPrefabBlocks(prefab).length).toBeGreaterThan(0);
    }
    expect(prefabWikiAnchorId("abandoned_castle")).toBe("prefab-abandoned-castle");
  });

  test("count the cottage's blocks, the planks among the most", () => {
    const counts = countPrefabBlocks(getPrefabDefinition("cottage"));
    const total = counts.reduce((sum, { count }) => sum + count, 0);
    expect(total).toBe(getPrefabDefinition("cottage").place({ anchor: [0, 0, 0], rotation: 0, seed: 1 }).blocks.length);
    expect(counts.slice(0, 3).map(({ block_type }) => block_type)).toContain("OAK_PLANKS");
    expect(buildPrefabWikiStats(getPrefabDefinition("cottage"))[0]?.value).toBe("9 × 11 blocks, 10 tall");
  });
});
