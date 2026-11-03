import { describe, expect, test } from "bun:test";
import {
  blockCellKey,
  createWorldBlock,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { describeChestTarget, resolveChestRightClick } from "./chest-right-click";

function world(...blocks: WorldBlockDefinition[]) {
  const map = new Map(blocks.map((block) => [blockCellKey(...block.position), block]));
  return (x: number, y: number, z: number) => map.get(blockCellKey(x, y, z));
}

const atBlock = (cell: [number, number, number]): TWorldTargetRaycastHit => ({
  kind: "block",
  cell,
  place_cell: [cell[0], cell[1] + 1, cell[2]],
  distance: 2,
});

describe("resolveChestRightClick", () => {
  const chest = createWorldBlock("CHEST", [1, 0, 2], { facing: "east" });

  test("an aimed chest opens", () => {
    expect(resolveChestRightClick(atBlock([1, 0, 2]), world(chest))).toEqual({
      cell: [1, 0, 2],
      block: chest,
    });
  });

  test("a barrel, the smaller container, opens the same way", () => {
    const barrel = createWorldBlock("BARREL", [3, 1, 2]);
    expect(resolveChestRightClick(atBlock([3, 1, 2]), world(barrel))).toEqual({
      cell: [3, 1, 2],
      block: barrel,
    });
    expect(describeChestTarget(barrel)).toEqual({ title: "Barrel", action: "Right click to open" });
  });

  test("anything else does not", () => {
    const dirt = createWorldBlock("DIRT", [1, 0, 2]);
    expect(resolveChestRightClick(atBlock([1, 0, 2]), world(dirt))).toBeNull();
    expect(resolveChestRightClick(atBlock([1, 0, 2]), world())).toBeNull();
    expect(resolveChestRightClick(null, world(chest))).toBeNull();
    expect(
      resolveChestRightClick(
        { kind: "terrain", point: [1.5, 0, 2.5], place_cell: [1, 0, 2], distance: 2 },
        world(chest),
      ),
    ).toBeNull();
  });
});

describe("describeChestTarget", () => {
  test("a chest says how to open it; nothing else says anything", () => {
    expect(describeChestTarget(createWorldBlock("CHEST", [0, 0, 0]))).toEqual({
      title: "Chest",
      action: "Right click to open",
    });
    expect(describeChestTarget(createWorldBlock("DIRT", [0, 0, 0]))).toBeNull();
    expect(describeChestTarget(undefined)).toBeNull();
  });
});
