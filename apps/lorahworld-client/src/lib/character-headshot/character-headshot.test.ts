import { describe, expect, test } from "bun:test";
import {
  DefaultCharacterAppearance,
  PlayerModelShape,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import { characterAppearanceCacheKey } from "./characterAppearanceCacheKey";
import { getHeadshotFrame, type IHeadshotFrame } from "./headshot-framing";

describe("characterAppearanceCacheKey", () => {
  test("is the same for equal appearances written in a different key order", () => {
    const a: PlayerAppearanceDefinition = {
      version: 1,
      skinColor: "#aabbcc",
      hairStyle: "curly",
    };
    const b: PlayerAppearanceDefinition = {
      hairStyle: "curly",
      skinColor: "#aabbcc",
      version: 1,
    };
    expect(characterAppearanceCacheKey(a)).toBe(characterAppearanceCacheKey(b));
  });

  test("treats an explicitly undefined field as absent", () => {
    expect(
      characterAppearanceCacheKey({ version: 1, hasGlasses: undefined }),
    ).toBe(characterAppearanceCacheKey({ version: 1 }));
  });

  test("differs whenever any field differs", () => {
    const base: PlayerAppearanceDefinition = { ...DefaultCharacterAppearance };
    const variants: readonly PlayerAppearanceDefinition[] = [
      base,
      { ...base, hairStyle: "spiky" },
      { ...base, skinColor: "#000000" },
      { ...base, eyeSize: 1.5 },
      { ...base, hasGlasses: true },
    ];
    const keys = new Set(variants.map(characterAppearanceCacheKey));
    expect(keys.size).toBe(variants.length);
  });
});

describe("getHeadshotFrame", () => {
  const shoulderY: number = new PlayerModelShape().shoulderLeft.y;
  /** Head joint of the shared rig; the head sphere is centred on it. */
  const headY: number = new PlayerModelShape().head.y;

  test("keeps the whole model above the shoulders in shot", () => {
    const modelTopY: number = headY + 1.05;
    const frame: IHeadshotFrame = getHeadshotFrame(modelTopY);

    const top: number = frame.centerY + frame.halfExtent;
    const bottom: number = frame.centerY - frame.halfExtent;
    expect(top).toBeGreaterThan(modelTopY);
    expect(bottom).toBeLessThan(shoulderY);
  });

  test("includes some chest below the shoulders", () => {
    const frame: IHeadshotFrame = getHeadshotFrame(headY + 1.05);
    expect(frame.centerY - frame.halfExtent).toBeLessThan(shoulderY - 0.25);
  });

  test("grows to fit a taller model, keeping the bottom of the frame put", () => {
    const short: IHeadshotFrame = getHeadshotFrame(headY + 1.05);
    const tall: IHeadshotFrame = getHeadshotFrame(headY + 2);

    expect(tall.halfExtent).toBeGreaterThan(short.halfExtent);
    expect(tall.centerY + tall.halfExtent).toBeGreaterThan(
      short.centerY + short.halfExtent,
    );
    expect(tall.centerY - tall.halfExtent).toBeCloseTo(
      short.centerY - short.halfExtent,
      6,
    );
  });

  test("never produces an inverted frame for a model shorter than the cut-off", () => {
    const frame: IHeadshotFrame = getHeadshotFrame(0);
    expect(frame.halfExtent).toBeGreaterThan(0);
  });

  test("frames a height-scaled character around their scaled shoulders", () => {
    for (const heightScale of [0.8, 1.2]) {
      // The model renders uniformly scaled, so its top scales with it too
      const modelTopY: number = (headY + 1.05) * heightScale;
      const frame: IHeadshotFrame = getHeadshotFrame(modelTopY, { height: heightScale });

      const top: number = frame.centerY + frame.halfExtent;
      const bottom: number = frame.centerY - frame.halfExtent;
      expect(top).toBeGreaterThan(modelTopY);
      // The crop still sits below the shoulders (which the scale moved)...
      expect(bottom).toBeLessThan(shoulderY * heightScale);
      // ...but stays a head-and-shoulders portrait, not a full body shot.
      expect(bottom).toBeGreaterThan(0);
    }
  });
});
