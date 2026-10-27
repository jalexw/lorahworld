import { describe, expect, test } from "bun:test";
import {
  blockCellKey,
  createWorldBlock,
  type TWorldTargetRaycastHit,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import {
  describeCraftingStationTarget,
  resolveCraftingStationRightClick,
} from "./station-right-click";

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

describe("resolveCraftingStationRightClick", () => {
  test("an aimed station opens the dialog at it", () => {
    const bench = createWorldBlock("WORKBENCH", [1, 0, 2]);
    expect(resolveCraftingStationRightClick(atBlock([1, 0, 2]), world(bench))).toEqual({
      cell: [1, 0, 2],
      station: "workbench",
    });
    const fire = createWorldBlock("CAMPFIRE", [0, 0, 0]);
    expect(resolveCraftingStationRightClick(atBlock([0, 0, 0]), world(fire))?.station).toBe(
      "campfire",
    );
  });

  test("anything else does not", () => {
    const dirt = createWorldBlock("DIRT", [1, 0, 2]);
    expect(resolveCraftingStationRightClick(atBlock([1, 0, 2]), world(dirt))).toBeNull();
    expect(resolveCraftingStationRightClick(null, world())).toBeNull();
  });

  test("the crosshair hint names the station", () => {
    expect(describeCraftingStationTarget(createWorldBlock("ALCHEMY_TABLE", [0, 0, 0]))).toEqual({
      title: "Alchemy Table",
      action: "Right click to brew",
    });
    expect(describeCraftingStationTarget(createWorldBlock("WORKBENCH", [0, 0, 0]))?.action).toBe(
      "Right click to craft",
    );
    expect(describeCraftingStationTarget(createWorldBlock("DIRT", [0, 0, 0]))).toBeNull();
  });
});
