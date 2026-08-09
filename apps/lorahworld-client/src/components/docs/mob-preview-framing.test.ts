import { describe, expect, test } from "bun:test";
import {
  getMobPreviewFrame,
  type IMobModelBounds,
  type IMobPreviewFrame,
} from "./mob-preview-framing";

const FOV: number = (35 * Math.PI) / 180;

const SLIME_LIKE: IMobModelBounds = {
  minY: 0,
  maxY: 0.9,
  horizontalRadius: 0.62,
};

describe("getMobPreviewFrame", () => {
  test("looks at the middle of the model", () => {
    const frame: IMobPreviewFrame = getMobPreviewFrame(SLIME_LIKE, FOV, 1.6);
    expect(frame.targetY).toBeCloseTo(0.45);
  });

  test("a model that does not sit on the ground is still centred", () => {
    const frame: IMobPreviewFrame = getMobPreviewFrame(
      { minY: 0.5, maxY: 2.5, horizontalRadius: 0.4 },
      FOV,
      1.6,
    );
    expect(frame.targetY).toBeCloseTo(1.5);
  });

  test("a taller mob is framed from further back", () => {
    const short: IMobPreviewFrame = getMobPreviewFrame(SLIME_LIKE, FOV, 1.6);
    const tall: IMobPreviewFrame = getMobPreviewFrame(
      { ...SLIME_LIKE, maxY: 2.4 },
      FOV,
      1.6,
    );
    expect(tall.distance).toBeGreaterThan(short.distance);
  });

  test("a narrow viewport backs off to fit the model's width", () => {
    const wide: IMobPreviewFrame = getMobPreviewFrame(SLIME_LIKE, FOV, 1.6);
    const narrow: IMobPreviewFrame = getMobPreviewFrame(SLIME_LIKE, FOV, 0.5);
    expect(narrow.distance).toBeGreaterThan(wide.distance);
  });

  test("the whole model fits inside the frustum, with padding", () => {
    const frame: IMobPreviewFrame = getMobPreviewFrame(SLIME_LIKE, FOV, 1.6);
    const halfVisibleHeight: number = frame.distance * Math.tan(FOV / 2);
    expect(halfVisibleHeight).toBeGreaterThan(
      (SLIME_LIKE.maxY - SLIME_LIKE.minY) / 2,
    );
  });

  test("an empty model does not put the camera inside itself", () => {
    const frame: IMobPreviewFrame = getMobPreviewFrame(
      { minY: 0, maxY: 0, horizontalRadius: 0 },
      FOV,
      1.6,
    );
    expect(frame.distance).toBeGreaterThan(0);
  });

  test("rejects nonsense inputs", () => {
    expect(() => getMobPreviewFrame(SLIME_LIKE, 0, 1.6)).toThrow(TypeError);
    expect(() => getMobPreviewFrame(SLIME_LIKE, FOV, 0)).toThrow(TypeError);
    expect(() =>
      getMobPreviewFrame(
        { minY: 0, maxY: Number.POSITIVE_INFINITY, horizontalRadius: 1 },
        FOV,
        1.6,
      ),
    ).toThrow(TypeError);
  });
});
