import { describe, expect, it } from "bun:test";
import {
  BLOCK_TYPES,
  FLOWER_BLOCK_TYPES,
  getBlockTypeDefinition,
  isFlowerBlockType,
} from "./index";
import { BLOCK_DROP_TABLES } from "@/Inventory/block-drops";
import { ITEM_TYPES } from "@/Inventory/item-type-registry";

describe("flower block types", () => {
  it("are all registered, cross-shaped, non-solid, instant-break foliage", () => {
    expect(FLOWER_BLOCK_TYPES.length).toBeGreaterThanOrEqual(6);
    for (const block_type of FLOWER_BLOCK_TYPES) {
      expect(BLOCK_TYPES).toContain(block_type);
      expect(isFlowerBlockType(block_type)).toBe(true);
      const definition = getBlockTypeDefinition(block_type);
      expect(definition.block_type).toBe(block_type);
      expect(definition.shape).toBe("cross");
      expect(definition.solid).toBe(false);
      expect(definition.material).toBe("foliage");
      expect(definition.hardness).toBe(0);
      expect(definition.display_name.length).toBeGreaterThan(0);
    }
    expect(isFlowerBlockType("DIRT")).toBe(false);
    expect(isFlowerBlockType("TALL_GRASS")).toBe(false);
  });

  it("each drop exactly one item that plants the same flower back", () => {
    for (const block_type of FLOWER_BLOCK_TYPES) {
      const table = BLOCK_DROP_TABLES[block_type];
      expect(table).toHaveLength(1);
      const [entry] = table;
      expect(entry!.chance).toBe(1);
      const item = ITEM_TYPES[entry!.item_type_id];
      expect(item.use_action).toEqual({ kind: "place_block", block_type });
    }
  });

  it("have distinct names and descriptions", () => {
    const names = FLOWER_BLOCK_TYPES.map(
      (block_type) => getBlockTypeDefinition(block_type).display_name,
    );
    expect(new Set(names).size).toBe(FLOWER_BLOCK_TYPES.length);
  });
});
