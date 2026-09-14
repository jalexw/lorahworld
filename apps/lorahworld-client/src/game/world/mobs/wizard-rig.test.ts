import { describe, expect, it } from "bun:test";
import { EVIL_WIZARD_APPEARANCE, GOBLIN_APPEARANCE } from "@lorahworld/common/Combat";
import { getCharacterHeightScale, PlayerModelShape } from "@lorahworld/common/player";
import { GOBLIN_HEALTH_BAR_HEIGHT } from "./goblin-rig";
import {
  EVIL_WIZARD_HEALTH_BAR_HEIGHT,
  WIZARD_HAT_BRIM_RADIUS,
  WIZARD_HAT_BRIM_Y,
  WIZARD_HAT_CONE_CENTER_Y,
  WIZARD_HAT_TIP_Y,
  WIZARD_HEAD_RADIUS,
} from "./wizard-rig";

describe("wizard rig", () => {
  it("perches the hat on the crown of the head with the cone standing on the brim", () => {
    expect(WIZARD_HAT_BRIM_Y).toBeGreaterThan(0);
    expect(WIZARD_HAT_BRIM_Y).toBeLessThan(WIZARD_HEAD_RADIUS);
    expect(WIZARD_HAT_BRIM_RADIUS).toBeGreaterThan(WIZARD_HEAD_RADIUS);
    expect(WIZARD_HAT_CONE_CENTER_Y).toBeGreaterThan(WIZARD_HAT_BRIM_Y);
    expect(WIZARD_HAT_TIP_Y).toBeGreaterThan(WIZARD_HAT_CONE_CENTER_Y);
  });

  it("floats the health bar above the hat's tip on the tallest rig, higher than a goblin's", () => {
    const headY = new PlayerModelShape({ bodyType: EVIL_WIZARD_APPEARANCE.bodyType }).head.y;
    const scale = getCharacterHeightScale(EVIL_WIZARD_APPEARANCE);
    expect(EVIL_WIZARD_HEALTH_BAR_HEIGHT).toBeGreaterThan(
      (headY + EVIL_WIZARD_APPEARANCE.headScale * WIZARD_HAT_TIP_Y) * scale,
    );
    expect(scale).toBeGreaterThan(getCharacterHeightScale(GOBLIN_APPEARANCE));
    expect(EVIL_WIZARD_HEALTH_BAR_HEIGHT).toBeGreaterThan(GOBLIN_HEALTH_BAR_HEIGHT);
  });
});
