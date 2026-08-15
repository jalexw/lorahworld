import { describe, expect, test } from "bun:test";
import {
  CHARACTER_HEIGHT_SCALE,
  getCharacterHeightScale,
} from "./character-height";

describe("getCharacterHeightScale", () => {
  test("resolves the default scale when the appearance has no height", () => {
    expect(getCharacterHeightScale(undefined)).toBe(
      CHARACTER_HEIGHT_SCALE.default,
    );
    expect(getCharacterHeightScale(null)).toBe(CHARACTER_HEIGHT_SCALE.default);
    expect(getCharacterHeightScale({})).toBe(CHARACTER_HEIGHT_SCALE.default);
    expect(getCharacterHeightScale({ height: undefined })).toBe(
      CHARACTER_HEIGHT_SCALE.default,
    );
  });

  test("passes an in-bounds height through unchanged", () => {
    expect(getCharacterHeightScale({ height: 0.85 })).toBe(0.85);
    expect(getCharacterHeightScale({ height: 1 })).toBe(1);
    expect(getCharacterHeightScale({ height: 1.2 })).toBe(1.2);
  });

  test("clamps out-of-bounds heights to the schema's bounds", () => {
    expect(getCharacterHeightScale({ height: 0 })).toBe(
      CHARACTER_HEIGHT_SCALE.min,
    );
    expect(getCharacterHeightScale({ height: 100 })).toBe(
      CHARACTER_HEIGHT_SCALE.max,
    );
  });

  test("treats a non-finite height as unset", () => {
    expect(getCharacterHeightScale({ height: Number.NaN })).toBe(
      CHARACTER_HEIGHT_SCALE.default,
    );
    expect(getCharacterHeightScale({ height: Infinity })).toBe(
      CHARACTER_HEIGHT_SCALE.default,
    );
  });

  test("the bounds surround the classic scale", () => {
    expect(CHARACTER_HEIGHT_SCALE.min).toBeLessThan(
      CHARACTER_HEIGHT_SCALE.default,
    );
    expect(CHARACTER_HEIGHT_SCALE.max).toBeGreaterThan(
      CHARACTER_HEIGHT_SCALE.default,
    );
  });
});
