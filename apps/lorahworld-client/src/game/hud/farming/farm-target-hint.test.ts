import { describe, expect, test } from "bun:test";
import { createWorldBlock } from "@lorahworld/common/Blocks";
import { describeFarmTarget, isSameFarmTargetHint } from "./farm-target-hint";

describe("describeFarmTarget", () => {
  test("names a growing block's stage, and its harvest once it is ready", () => {
    expect(describeFarmTarget(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 2 }), undefined)).toEqual({
      title: "Bee hive",
      detail: "Half full (3/5)",
      action: null,
      ready: false,
    });
    expect(describeFarmTarget(createWorldBlock("BEE_HIVE", [0, 0, 0], { growth_stage: 4 }), undefined)).toEqual({
      title: "Bee hive",
      detail: "Full of honey (5/5)",
      action: "Right click: Collect honey",
      ready: true,
    });
    expect(describeFarmTarget(createWorldBlock("WHEAT", [0, 0, 0], { growth_stage: 4 }), undefined)?.action).toBe(
      "Right click: Harvest",
    );
  });

  test("tells tilled soil apart, offering to sow when seeds are held", () => {
    const soil = createWorldBlock("TILLED_SOIL", [0, 0, 0]);
    expect(describeFarmTarget(soil, undefined)?.action).toBeNull();
    expect(describeFarmTarget(soil, { kind: "plant", block_type: "WHEAT" })?.action).toBe("Right click: Sow");
  });

  test("says nothing about other blocks, or nothing aimed at", () => {
    expect(describeFarmTarget(createWorldBlock("DIRT", [0, 0, 0]), undefined)).toBeNull();
    expect(describeFarmTarget(undefined, undefined)).toBeNull();
  });

  test("compares hints by what they say", () => {
    const a = describeFarmTarget(createWorldBlock("WHEAT", [0, 0, 0]), undefined);
    const b = describeFarmTarget(createWorldBlock("WHEAT", [5, 0, 5]), undefined);
    expect(isSameFarmTargetHint(a, b)).toBe(true);
    expect(isSameFarmTargetHint(a, null)).toBe(false);
    expect(isSameFarmTargetHint(null, null)).toBe(true);
  });
});
