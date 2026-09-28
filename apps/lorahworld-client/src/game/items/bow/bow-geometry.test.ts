import { describe, expect, test } from "bun:test";
import { bowIds } from "@lorahworld/common/Archery";
import {
  BOW_LIMB_SEGMENTS,
  BOW_MODEL_SPECS,
  bowSegmentTransform,
  computeBowPose,
} from "./bow-geometry";

describe("Bow geometry", () => {
  test("every bow has a model", () => {
    for (const bow_id of bowIds) {
      expect(BOW_MODEL_SPECS[bow_id].limb_length).toBeGreaterThan(0);
    }
  });

  test("braced, the string runs straight between the tips behind the grip", () => {
    const spec = BOW_MODEL_SPECS.hunting_bow;
    const pose = computeBowPose(spec, 0);
    expect(pose.nock_z).toBeCloseTo(-spec.brace_height);
    expect(pose.tip[1]).toBeCloseTo(pose.nock_z);
    expect(pose.limb).toHaveLength(BOW_LIMB_SEGMENTS + 1);
    expect(pose.limb[0]).toEqual([0, 0]);
    expect(pose.limb[BOW_LIMB_SEGMENTS]).toEqual(pose.tip);
  });

  test("drawn, the nock comes back further than the tips, which bend back and in", () => {
    const spec = BOW_MODEL_SPECS.longbow;
    const rest = computeBowPose(spec, 0);
    const full = computeBowPose(spec, 1);
    expect(full.nock_z).toBeCloseTo(-(spec.brace_height + spec.max_pull));
    expect(full.nock_z).toBeLessThan(full.tip[1]);
    expect(full.tip[1]).toBeLessThan(rest.tip[1]);
    expect(full.tip[0]).toBeLessThan(rest.tip[0]);
    // Pull is clamped
    expect(computeBowPose(spec, 5).nock_z).toBeCloseTo(full.nock_z);
  });

  test("a segment transform lays a unit cylinder between its points", () => {
    const straightUp = bowSegmentTransform([0, 0], [1, 0]);
    expect(straightUp.length).toBeCloseTo(1);
    expect(straightUp.rotation_x).toBeCloseTo(0);
    expect(straightUp.position).toEqual([0, 0.5, 0]);
    const back = bowSegmentTransform([0, 0], [0, -2]);
    expect(back.length).toBeCloseTo(2);
    // (0, cos θ, sin θ) must point to -Z
    expect(Math.cos(back.rotation_x)).toBeCloseTo(0);
    expect(Math.sin(back.rotation_x)).toBeCloseTo(-1);
  });
});
