import { describe, expect, test } from "bun:test";
import {
  blockCellKey,
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { findMapDungeonRifts } from "./map-dungeon-rifts";

function blockMapOf(
  blocks: readonly WorldBlockDefinition[],
): Record<string, WorldBlockDefinition> {
  return Object.fromEntries(
    blocks.map((block) => [blockCellKey(...block.position), block]),
  );
}

function riftCell(cell: BlockCellPosition, destination: string): WorldBlockDefinition {
  return createWorldBlock("DUNGEON_PORTAL", cell, {
    portal_destination: destination,
  });
}

describe("findMapDungeonRifts", () => {
  test("no rifts among ordinary blocks", () => {
    expect(
      findMapDungeonRifts(
        blockMapOf([
          createWorldBlock("STONE", [0, 0, 0]),
          createWorldBlock("DUNGEON_GATE", [1, 0, 0]),
        ]),
      ),
    ).toEqual([]);
  });

  test("a rift's cells make one marker at their middle", () => {
    const rifts = findMapDungeonRifts(
      blockMapOf([
        riftCell([4, 10, -3], "dungeon-aaaaaaaaaaaa"),
        riftCell([5, 10, -3], "dungeon-aaaaaaaaaaaa"),
        riftCell([4, 11, -3], "dungeon-aaaaaaaaaaaa"),
        riftCell([5, 11, -3], "dungeon-aaaaaaaaaaaa"),
        createWorldBlock("DUNGEON_GATE", [3, 10, -3]),
      ]),
    );
    expect(rifts).toEqual([{ key: "dungeon-aaaaaaaaaaaa", x: 5, z: -2.5 }]);
  });

  test("rifts to different dungeons are marked apart", () => {
    const rifts = findMapDungeonRifts(
      blockMapOf([
        riftCell([0, 0, 0], "dungeon-aaaaaaaaaaaa"),
        riftCell([20, 0, 7], "dungeon-bbbbbbbbbbbb"),
      ]),
    );
    expect(rifts).toEqual([
      { key: "dungeon-aaaaaaaaaaaa", x: 0.5, z: 0.5 },
      { key: "dungeon-bbbbbbbbbbbb", x: 20.5, z: 7.5 },
    ]);
  });
});
