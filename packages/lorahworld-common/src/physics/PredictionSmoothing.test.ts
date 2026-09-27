import { describe, it, expect } from "bun:test";
import {
  TELEPORT_CORRECTION_DISTANCE,
  interpolatePosition,
  smoothedCorrectionAfterReconcile,
} from "./PredictionSmoothing";

describe("interpolatePosition", () => {
  it("blends from the previous to the current position by alpha", () => {
    expect(interpolatePosition([0, 0, 0], [2, 4, -6], 0)).toEqual([0, 0, 0]);
    expect(interpolatePosition([0, 0, 0], [2, 4, -6], 0.5)).toEqual([1, 2, -3]);
    expect(interpolatePosition([0, 0, 0], [2, 4, -6], 1)).toEqual([2, 4, -6]);
  });

  it("clamps alpha to the step", () => {
    expect(interpolatePosition([0, 0, 0], [2, 4, -6], -1)).toEqual([0, 0, 0]);
    expect(interpolatePosition([0, 0, 0], [2, 4, -6], 3)).toEqual([2, 4, -6]);
  });
});

describe("smoothedCorrectionAfterReconcile", () => {
  it("carries the difference so the rendered position does not move", () => {
    const correction = smoothedCorrectionAfterReconcile([0, 0, 0], [1, 0, 1], [0.9, 0, 1.2]);
    expect(correction[0]).toBeCloseTo(0.1, 10);
    expect(correction[1]).toBeCloseTo(0, 10);
    expect(correction[2]).toBeCloseTo(-0.2, 10);
  });

  it("adds to whatever is still pending", () => {
    const correction = smoothedCorrectionAfterReconcile([0.05, 0, 0], [1, 0, 0], [0.9, 0, 0]);
    expect(correction[0]).toBeCloseTo(0.15, 10);
  });

  it("snaps (clears the correction) on a teleport-sized change", () => {
    expect(
      smoothedCorrectionAfterReconcile(
        [0.3, 0, 0],
        [0, 0, 0],
        [TELEPORT_CORRECTION_DISTANCE + 1, 0, 0],
      ),
    ).toEqual([0, 0, 0]);
  });
});
