import { describe, expect, test } from "bun:test";
import { getItemTypeDefinition, itemTypeIds, listItemTypeDefinitions } from "@/Inventory";
import { isEquipmentItemType } from "@/Inventory/equipment";
import { getMobTypeDefinition } from "@/Combat";
import { getLootTableDefinition } from "@/Structures";
import { LIGHT_ITEM_TYPE_IDS } from "./light-item-types";
import { LANTERN_LIGHT, TORCH_LIGHT } from "./held-light";
import { rollBlockDrops } from "./block-drops";

describe("the torch", () => {
  test("is a registered item that gives off light while held and does nothing on use", () => {
    expect(itemTypeIds).toContain("torch");
    const torch = getItemTypeDefinition("torch");
    expect(torch.held_light).toBe(TORCH_LIGHT);
    expect(torch.use_action).toBeUndefined();
    expect(torch.max_stack_size).toBeGreaterThan(1);
    expect(torch.icon_path).toBe("/items/torch.png");
  });

  test("lights a dozen blocks round its bearer in a warm, flickering glow", () => {
    expect(TORCH_LIGHT.radius).toBeGreaterThanOrEqual(10);
    expect(TORCH_LIGHT.radius).toBeLessThanOrEqual(14);
    expect(TORCH_LIGHT.flicker).toBeGreaterThan(0);
    expect(TORCH_LIGHT.flicker).toBeLessThan(0.5);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(TORCH_LIGHT.color.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g!);
    expect(g).toBeGreaterThan(b!);
  });

  test("is a resource, not gear (a keep_equipment death spills it)", () => {
    expect(isEquipmentItemType("torch")).toBe(false);
  });

  test("goblins carry torches, and a castle's storeroom keeps a stack", () => {
    expect(getMobTypeDefinition("goblin").loot?.some((entry) => entry.item_type_id === "torch")).toBe(true);
    expect(
      getLootTableDefinition("castle_storeroom").entries.some((entry) => entry.item_type_id === "torch"),
    ).toBe(true);
  });

  test("only the light items give off light", () => {
    for (const definition of listItemTypeDefinitions()) {
      expect([definition.item_type_id, definition.held_light !== undefined]).toEqual([
        definition.item_type_id,
        (LIGHT_ITEM_TYPE_IDS as readonly string[]).includes(definition.item_type_id),
      ]);
    }
  });
});

describe("the lantern", () => {
  test("lights the way while held, steadier than a torch, and sets down as a lantern block", () => {
    const lantern = getItemTypeDefinition("lantern");
    expect(lantern.held_light).toBe(LANTERN_LIGHT);
    expect(lantern.use_action).toEqual({ kind: "place_block", block_type: "LANTERN" });
    expect(LANTERN_LIGHT.flicker).toBeLessThan(TORCH_LIGHT.flicker);
    expect(LANTERN_LIGHT.radius).toBeGreaterThanOrEqual(8);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(LANTERN_LIGHT.color.slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(g!);
    expect(g).toBeGreaterThan(b!);
  });

  test("is a resource, not gear, and comes back whole when its block is broken", () => {
    expect(isEquipmentItemType("lantern")).toBe(false);
    expect(rollBlockDrops("LANTERN", () => 0)).toEqual([{ item_type_id: "lantern", quantity: 1 }]);
  });
});
