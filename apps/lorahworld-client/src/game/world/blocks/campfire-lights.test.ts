import { describe, expect, it } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import {
  campfireFlickerIntensity,
  campfireLightPosition,
  CAMPFIRE_LIGHT_FLICKER,
  CAMPFIRE_LIGHT_HEIGHT,
  CAMPFIRE_LIGHT_INTENSITY,
  selectCampfireLights,
} from "./campfire-lights";

describe("campfire lights", () => {
  it("hangs the light over the middle of the campfire's cell", () => {
    expect(campfireLightPosition(createWorldBlock("CAMPFIRE", [2, 3, -4]))).toEqual([
      2.5,
      3 + CAMPFIRE_LIGHT_HEIGHT,
      -3.5,
    ]);
  });

  it("lights only campfires, the nearest first, up to the limit", () => {
    const blocks = [
      createWorldBlock("CAMPFIRE", [10, 0, 0]),
      createWorldBlock("STONE", [1, 0, 0]),
      createWorldBlock("CAMPFIRE", [1, 0, 0]),
      createWorldBlock("CAMPFIRE", [-5, 0, 0]),
      createWorldBlock("CAMPFIRE", [30, 0, 0]),
    ];
    const lit = selectCampfireLights(blocks, [0, 0, 0], 3);
    expect(lit.map((l) => l.key)).toEqual(["1,0,0", "-5,0,0", "10,0,0"]);
    expect(selectCampfireLights(blocks, [0, 0, 0])).toHaveLength(4);
    expect(selectCampfireLights(blocks, [0, 0, 0], 0)).toHaveLength(0);
  });

  it("flickers around the base intensity without ever going dark", () => {
    for (let t = 0; t < 20; t += 0.05) {
      const intensity = campfireFlickerIntensity(t, 1.3);
      expect(intensity).toBeGreaterThan(CAMPFIRE_LIGHT_INTENSITY * (1 - CAMPFIRE_LIGHT_FLICKER));
      expect(intensity).toBeLessThan(CAMPFIRE_LIGHT_INTENSITY * (1 + CAMPFIRE_LIGHT_FLICKER));
    }
  });
});
