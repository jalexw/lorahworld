import { describe, expect, it } from "bun:test";
import { EVIL_WIZARD_APPEARANCE, GOBLIN_APPEARANCE } from "@lorahworld/common/Combat";
import { createPlayerModelShape, getCharacterHeightScale } from "@lorahworld/common/player";
import { GOBLIN_HEALTH_BAR_HEIGHT } from "./goblin-rig";
import { EVIL_WIZARD_HEALTH_BAR_HEIGHT } from "./wizard-rig";
import {
  HEAD_SPACE_RADIUS,
  WIZARD_HAT_BRIM_RADIUS,
  WIZARD_HAT_BRIM_Y,
  WIZARD_HAT_CONE_CENTER_Y,
  WIZARD_HAT_TIP_Y,
} from "@/game/equipment/wearables/wizard-hat-geometry";

describe("wizard rig", () => {
  it("perches the hat on the crown of the head with the cone standing on the brim", () => {
    expect(WIZARD_HAT_BRIM_Y).toBeGreaterThan(0);
    expect(WIZARD_HAT_BRIM_Y).toBeLessThan(HEAD_SPACE_RADIUS);
    expect(WIZARD_HAT_BRIM_RADIUS).toBeGreaterThan(HEAD_SPACE_RADIUS);
    expect(WIZARD_HAT_CONE_CENTER_Y).toBeGreaterThan(WIZARD_HAT_BRIM_Y);
    expect(WIZARD_HAT_TIP_Y).toBeGreaterThan(WIZARD_HAT_CONE_CENTER_Y);
  });

  it("floats the health bar above the worn hat's tip on the tallest rig, higher than a goblin's", () => {
    const shape = createPlayerModelShape(EVIL_WIZARD_APPEARANCE);
    const scale = getCharacterHeightScale(EVIL_WIZARD_APPEARANCE);
    expect(EVIL_WIZARD_HEALTH_BAR_HEIGHT).toBeGreaterThan(
      (shape.head.y + shape.rig.head.scale * EVIL_WIZARD_APPEARANCE.headScale * WIZARD_HAT_TIP_Y) *
        scale,
    );
    expect(scale).toBeGreaterThan(getCharacterHeightScale(GOBLIN_APPEARANCE));
    expect(EVIL_WIZARD_HEALTH_BAR_HEIGHT).toBeGreaterThan(GOBLIN_HEALTH_BAR_HEIGHT);
  });
});
