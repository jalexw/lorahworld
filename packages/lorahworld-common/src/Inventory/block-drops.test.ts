import { describe, expect, test } from "bun:test";
import { BLOCK_TYPES, getBlockTypeDefinition } from "@/Blocks/BlockType";
import {
  BERRY_BUSH_BERRY_DROP_RANGE,
  BLOCK_TYPES_DROPPING_NOTHING,
  BLOCK_DROP_REPLACEMENTS,
  BLOCK_DROP_TABLES,
  LEAVES_STICK_DROP_CHANCE,
  blockDropQuantityRange,
  listBlockDropItemTypes,
  rollBlockDrops,
} from "./block-drops";
import { getItemTypeDefinition } from "./item-type-registry";

describe("block drop tables", () => {
  test("every block type has a drop table that gives a block back", () => {
    for (const block_type of BLOCK_TYPES) {
      const table = BLOCK_DROP_TABLES[block_type];
      if ((BLOCK_TYPES_DROPPING_NOTHING as readonly string[]).includes(block_type)) {
        expect(table).toEqual([]);
        continue;
      }
      expect(table.length).toBeGreaterThan(0);
      // A block drops itself, unless it is one of the documented
      // replacements (a picked berry bush leaves a bare bush)
      const expectedBlock = BLOCK_DROP_REPLACEMENTS[block_type] ?? block_type;
      const placesBlockBack = table.some((entry) => {
        const action = getItemTypeDefinition(entry.item_type_id).use_action;
        // Seeds sow the crop they grow into
        return (
          entry.chance >= 1 &&
          (action?.kind === "place_block" || action?.kind === "plant") &&
          action.block_type === expectedBlock
        );
      });
      expect(placesBlockBack).toBe(true);
      for (const entry of table) {
        expect(entry.chance).toBeGreaterThan(0);
        expect(entry.chance).toBeLessThanOrEqual(1);
        const [min, max] = blockDropQuantityRange(entry);
        expect(Number.isInteger(min) && Number.isInteger(max)).toBe(true);
        expect(min).toBeGreaterThanOrEqual(1);
        expect(max).toBeGreaterThanOrEqual(min);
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

  test("a berry bush drops one to four berries and the bare bush, never a berry bush", () => {
    const [min, max] = BERRY_BUSH_BERRY_DROP_RANGE;
    expect(min).toBe(1);
    expect(max).toBe(4);
    expect(listBlockDropItemTypes("BERRY_BUSH")).toEqual(["berries", "bush"]);
    expect(listBlockDropItemTypes("BERRY_BUSH")).not.toContain("berry_bush");
    // The quantity roll spreads uniformly over the inclusive range
    const fewest = rollBlockDrops("BERRY_BUSH", () => 0);
    expect(fewest).toEqual([
      { item_type_id: "berries", quantity: 1 },
      { item_type_id: "bush", quantity: 1 },
    ]);
    const most = rollBlockDrops("BERRY_BUSH", () => 0.999);
    expect(most[0]).toEqual({ item_type_id: "berries", quantity: 4 });
    expect(rollBlockDrops("BERRY_BUSH", () => 0.5)[0]!.quantity).toBe(3);
    const seen = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const quantity = rollBlockDrops("BERRY_BUSH")[0]!.quantity;
      expect(quantity).toBeGreaterThanOrEqual(min);
      expect(quantity).toBeLessThanOrEqual(max);
      seen.add(quantity);
    }
    expect(seen.size).toBe(max - min + 1);
    // A plain bush just gives itself back
    expect(rollBlockDrops("BUSH")).toEqual([{ item_type_id: "bush", quantity: 1 }]);
  });

  test("listBlockDropItemTypes lists everything the block can drop", () => {
    expect(listBlockDropItemTypes("LEAVES")).toEqual([
      "leaves_block",
      "tree_stick",
    ]);
    expect(listBlockDropItemTypes("STONE")).toEqual(["stone_block"]);
  });
});
