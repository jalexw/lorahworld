import { describe, expect, it } from "bun:test";
import { blockFacingStep } from "@lorahworld/common/Blocks";
import placementFacingForCameraYaw from "./placement-facing";

describe("placementFacingForCameraYaw", () => {
  it("turns an orientable block's front back towards the camera", () => {
    // The camera looks along (sin yaw, 0, cos yaw)
    expect(placementFacingForCameraYaw("CHEST", Math.PI)).toBe("south"); // looking north
    expect(placementFacingForCameraYaw("CHEST", 0)).toBe("north"); // looking south
    expect(placementFacingForCameraYaw("STONE_STAIRS", Math.PI / 2)).toBe("west"); // looking east
    expect(placementFacingForCameraYaw("STONE_STAIRS", -Math.PI / 2)).toBe("east"); // looking west
    for (let i = 0; i < 64; i++) {
      const yaw = (i / 64) * Math.PI * 2 - Math.PI;
      const [dx, dz] = blockFacingStep(placementFacingForCameraYaw("CHEST", yaw)!);
      // The front points against the look, never with it
      expect(dx * Math.sin(yaw) + dz * Math.cos(yaw)).toBeLessThan(0);
    }
  });

  it("gives every other block no facing", () => {
    for (const block_type of ["STONE_BRICKS", "COBBLESTONE", "STONE_BATTLEMENT", "DIRT", "FLOWER"] as const) {
      expect(placementFacingForCameraYaw(block_type, 1)).toBeUndefined();
    }
  });
});
