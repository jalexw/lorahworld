import { describe, expect, test } from "bun:test";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import {
  TORCH_FLAME_BASE_Y,
  TORCH_TOP_Y,
} from "../torch-dimensions";
import { getHeldItemLightAnchorY } from "./held-item-light-anchors";

describe("held item light anchors", () => {
  test("the torch's light hangs in its flame", () => {
    const y = getHeldItemLightAnchorY("torch");
    expect(y).toBeGreaterThan(TORCH_FLAME_BASE_Y);
    expect(y).toBeLessThan(TORCH_TOP_Y);
  });

  test("every light item's light hangs above the hand", () => {
    for (const definition of listItemTypeDefinitions()) {
      if (definition.held_light) {
        expect(getHeldItemLightAnchorY(definition.item_type_id)).toBeGreaterThan(0);
      }
    }
  });
});
