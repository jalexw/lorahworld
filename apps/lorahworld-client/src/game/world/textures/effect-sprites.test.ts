import { describe, expect, it } from "bun:test";
import {
  getStatusEffectDefinition,
  statusEffectIds,
} from "@lorahworld/common/StatusEffects";
import { EFFECT_ICON_SPRITES } from "./effect-sprites";
import { expectIcon, pixelKey, publicAssetExists } from "./sprite-test-helpers";

describe("status effect sprites", () => {
  it("renders a 16×16 icon for every status effect", () => {
    for (const id of statusEffectIds) {
      expectIcon(EFFECT_ICON_SPRITES[id](), 20);
    }
  });

  it("gives every status effect a look of its own", () => {
    const keys = new Set(statusEffectIds.map((id) => pixelKey(EFFECT_ICON_SPRITES[id]())));
    expect(keys.size).toBe(statusEffectIds.length);
  });

  it("has a rendered icon under public/ at every effect's icon path", () => {
    for (const id of statusEffectIds) {
      const { icon_path } = getStatusEffectDefinition(id);
      expect(icon_path).toBe(`/effects/${id}.png`);
      expect([id, publicAssetExists(icon_path)]).toEqual([id, true]);
    }
  });
});
