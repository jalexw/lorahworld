import { describe, expect, test } from "bun:test";
import { BLOCK_TYPES, getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  BLOCK_DROP_TABLES,
  LEAVES_STICK_DROP_CHANCE,
  listBlockDropItemTypes,
  rollBlockDrops,
} from "./block-drops";
import { getItemTypeDefinition } from "./item-type-registry";

describe("block drop tables", () => {
  test("every block type has a drop table that gives the block back", () => {
    for (const block_type of BLOCK_TYPES) {
      const table = BLOCK_DROP_TABLES[block_type];
      expect(table.length).toBeGreaterThan(0);
      const placesItself = table.some((entry) => {
        const action = getItemTypeDefinition(entry.item_type_id).use_action;
        return (
          entry.chance >= 1 &&
          action?.kind === "place_block" &&
          action.block_type === block_type
        );
      });
      expect(placesItself).toBe(true);
      for (const entry of table) {
        expect(entry.chance).toBeGreaterThan(0);
        expect(entry.chance).toBeLessThanOrEqual(1);
      }
      // Sanity: the registry knows the block
      expect(getBlockTypeDefinition(block_type).block_type).toBe(block_type);
    }
  });

  test("guaranteed drops always roll, chance drops follow the roll", () => {
    const never = rollBlockDrops("LEAVES", () => 0.99);
    expect(never.map((d) => d.item_type_id)).toEqual(["leaves_block"]);
    const always = rollBlockDrops("LEAVES", () => LEAVES_STICK_DROP_CHANCE / 2);
    expect(always.map((d) => d.item_type_id)).toEqual([
      "leaves_block",
      "tree_stick",
    ]);
    expect(always.every((d) => d.quantity === 1)).toBe(true);
  });

  test("listBlockDropItemTypes lists everything the block can drop", () => {
    expect(listBlockDropItemTypes("LEAVES")).toEqual([
      "leaves_block",
      "tree_stick",
    ]);
    expect(listBlockDropItemTypes("STONE")).toEqual(["stone_block"]);
  });
});
