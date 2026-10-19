import { describe, expect, test } from "bun:test";
import {
  createWorldBlock,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { blockChunksOf, withCellEdits } from "@/stores/block-chunks";
import { findMapDungeonRifts } from "./map-dungeon-rifts";
import { mapDungeonRiftsFor } from "./draw-map-dungeon-rifts";

function riftCell(cell: BlockCellPosition, destination: string): WorldBlockDefinition {
  return createWorldBlock("DUNGEON_PORTAL", cell, {
    portal_destination: destination,
  });
}

describe("findMapDungeonRifts", () => {
  test("no rifts among ordinary blocks", () => {
    expect(
      findMapDungeonRifts([
        createWorldBlock("STONE", [0, 0, 0]),
        createWorldBlock("DUNGEON_GATE", [1, 0, 0]),
      ]),
    ).toEqual([]);
  });

  test("a rift's cells make one marker at their middle", () => {
    const rifts = findMapDungeonRifts([
      riftCell([4, 10, -3], "dungeon-aaaaaaaaaaaa"),
      riftCell([5, 10, -3], "dungeon-aaaaaaaaaaaa"),
      riftCell([4, 11, -3], "dungeon-aaaaaaaaaaaa"),
      riftCell([5, 11, -3], "dungeon-aaaaaaaaaaaa"),
      createWorldBlock("DUNGEON_GATE", [3, 10, -3]),
    ]);
    expect(rifts).toEqual([{ key: "dungeon-aaaaaaaaaaaa", x: 5, z: -2.5 }]);
  });

  test("rifts to different dungeons are marked apart", () => {
    const rifts = findMapDungeonRifts([
      riftCell([0, 0, 0], "dungeon-aaaaaaaaaaaa"),
      riftCell([20, 0, 7], "dungeon-bbbbbbbbbbbb"),
    ]);
    expect(rifts).toEqual([
      { key: "dungeon-aaaaaaaaaaaa", x: 0.5, z: 0.5 },
      { key: "dungeon-bbbbbbbbbbbb", x: 20.5, z: 7.5 },
    ]);
  });
});

describe("mapDungeonRiftsFor", () => {
  test("a rift straddling a chunk border is still one marker", () => {
    const chunks = blockChunksOf([
      riftCell([9, 0, 0], "dungeon-aaaaaaaaaaaa"),
      riftCell([10, 0, 0], "dungeon-aaaaaaaaaaaa"),
      createWorldBlock("STONE", [3, 0, 3]),
    ]);
    expect(chunks.size).toBe(2);
    expect(mapDungeonRiftsFor(chunks)).toEqual([{ key: "dungeon-aaaaaaaaaaaa", x: 10, z: 0.5 }]);
  });

  test("is kept for the same blocks and redone when they change", () => {
    const chunks = blockChunksOf([riftCell([0, 0, 0], "dungeon-aaaaaaaaaaaa")]);
    const rifts = mapDungeonRiftsFor(chunks);
    expect(mapDungeonRiftsFor(chunks)).toBe(rifts);
    const closed = withCellEdits(chunks, [[[0, 0, 0], null]]);
    expect(mapDungeonRiftsFor(closed)).toEqual([]);
  });
});
