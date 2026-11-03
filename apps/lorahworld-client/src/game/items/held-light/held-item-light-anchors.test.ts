import { describe, expect, test } from "bun:test";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import {
  TORCH_FLAME_BASE_Y,
  TORCH_TOP_Y,
} from "../torch-dimensions";
import { getHeldItemLightAnchorY, HELD_LANTERN_GLASS_Y } from "./held-item-light-anchors";
import { HELD_BLOCK_LIFT, heldBlockScale } from "../held-block-dimensions";

describe("held item light anchors", () => {
  test("the torch's light hangs in its flame", () => {
    const y = getHeldItemLightAnchorY("torch");
    expect(y).toBeGreaterThan(TORCH_FLAME_BASE_Y);
    expect(y).toBeLessThan(TORCH_TOP_Y);
  });

  test("the hand lantern's light hangs in its glass, inside the carried lantern", () => {
    expect(getHeldItemLightAnchorY("lantern")).toBe(HELD_LANTERN_GLASS_Y);
    expect(HELD_LANTERN_GLASS_Y).toBeGreaterThan(HELD_BLOCK_LIFT);
    // Below the lantern's roof (the lantern is a little over half a block tall)
    expect(HELD_LANTERN_GLASS_Y).toBeLessThan(HELD_BLOCK_LIFT + 0.4 * heldBlockScale("lantern"));
  });

  test("every light item's light hangs above the hand", () => {
    for (const definition of listItemTypeDefinitions()) {
      if (definition.held_light) {
        expect(getHeldItemLightAnchorY(definition.item_type_id)).toBeGreaterThan(0);
      }
    }
  });
});
