import { describe, expect, test } from "bun:test";
import { getPrefabDefinition } from "@lorahworld/common/Prefabs";
import { prefabGhost } from "./prefab-ghost";

describe("the prefab ghost", () => {
  test("is the prefab's blocks about its anchor, in its bounds, facing its front", () => {
    const ghost = prefabGhost("cottage", 0, 1);
    const placed = getPrefabDefinition("cottage").place({ anchor: [0, 0, 0], rotation: 0, seed: 1 });
    expect(ghost.count).toBe(placed.blocks.length);
    expect(ghost.bounds).toEqual(placed.bounds);
    expect(ghost.front).toEqual([0, 1]);
    expect(prefabGhost("cottage", 1, 1).front).toEqual([-1, 0]);
    for (let i = 0; i < ghost.count; i++) {
      const [x, y, z] = [ghost.cells[3 * i]!, ghost.cells[3 * i + 1]!, ghost.cells[3 * i + 2]!];
      expect(x >= ghost.bounds.min[0] && x <= ghost.bounds.max[0]).toBeTrue();
      expect(y >= ghost.bounds.min[1] && y <= ghost.bounds.max[1]).toBeTrue();
      expect(z >= ghost.bounds.min[2] && z <= ghost.bounds.max[2]).toBeTrue();
    }
  });

  test("is built once per prefab, rotation and (for a rolled one) seed", () => {
    expect(prefabGhost("cottage", 2, 1)).toBe(prefabGhost("cottage", 2, 99));
    expect(prefabGhost("abandoned_castle", 0, 1)).toBe(prefabGhost("abandoned_castle", 0, 1));
    expect(prefabGhost("abandoned_castle", 0, 1)).not.toBe(prefabGhost("abandoned_castle", 0, 2));
  });
});
