import { describe, expect, it } from "bun:test";
import { BIRD_ITEM_TYPE_IDS, getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { NEST_SPRITES } from "./nest-sprites";
import { expectIcon, publicAssetExists } from "./sprite-test-helpers";

describe("nest sprites", () => {
  it("renders a 16×16 icon with transparent corners for every bird item, its PNG written", () => {
    for (const id of BIRD_ITEM_TYPE_IDS) {
      const image = NEST_SPRITES[id]();
      expectIcon(image, 80);
      expect(image.data[3]).toBe(0);
      expect(image.data[(15 * 16 + 15) * 4 + 3]).toBe(0);
      const { icon_path } = getItemTypeDefinition(id);
      expect(icon_path).toBe(`/items/${id}.png`);
      expect([id, publicAssetExists(icon_path)]).toEqual([id, true]);
    }
  });

  it("the nest item places the nest block", () => {
    const action = getItemTypeDefinition("bird_nest").use_action;
    expect(action).toEqual({ kind: "place_block", block_type: "BIRD_NEST" });
  });
});
