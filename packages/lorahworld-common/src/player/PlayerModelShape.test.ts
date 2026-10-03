import { describe, expect, test } from "bun:test";
import { PlayerModelShape } from "./PlayerModelShape";

describe("PlayerModelShape", () => {
  test("defaults to the classic (male) rig", () => {
    const defaulted = new PlayerModelShape();
    const male = new PlayerModelShape({ bodyType: "male" });

    expect(defaulted.shoulderLeft.x).toBe(male.shoulderLeft.x);
    expect(defaulted.head.y).toBeCloseTo(2.168);
    expect(defaulted.torsoTop.y).toBeCloseTo(1.664);
    expect(defaulted.hipLeft.y).toBeCloseTo(0.82);
  });

  test("the female build narrows the shoulders without touching their height", () => {
    const male = new PlayerModelShape({ bodyType: "male" });
    const female = new PlayerModelShape({ bodyType: "female" });

    expect(Math.abs(female.shoulderLeft.x)).toBeLessThan(
      Math.abs(male.shoulderLeft.x),
    );
    expect(Math.abs(female.shoulderRight.x)).toBeLessThan(
      Math.abs(male.shoulderRight.x),
    );
    expect(female.shoulderLeft.y).toBeCloseTo(male.shoulderLeft.y);
    expect(female.shoulderRight.y).toBeCloseTo(male.shoulderRight.y);
  });

  test("the arms follow the narrowed shoulders inward", () => {
    const male = new PlayerModelShape({ bodyType: "male" });
    const female = new PlayerModelShape({ bodyType: "female" });
    const shoulderShift: number =
      Math.abs(male.shoulderLeft.x) - Math.abs(female.shoulderLeft.x);

    expect(shoulderShift).toBeGreaterThan(0);
    expect(Math.abs(male.elbowLeft.x) - Math.abs(female.elbowLeft.x)).toBeCloseTo(
      shoulderShift,
    );
    expect(Math.abs(male.handRight.x) - Math.abs(female.handRight.x)).toBeCloseTo(
      shoulderShift,
    );
    // Arm segment heights are unchanged — only the x placement moves
    expect(female.elbowLeft.y).toBeCloseTo(male.elbowLeft.y);
    expect(female.handLeft.y).toBeCloseTo(male.handLeft.y);
  });

  test("body type leaves the legs, torso and head untouched", () => {
    const male = new PlayerModelShape({ bodyType: "male" });
    const female = new PlayerModelShape({ bodyType: "female" });

    for (const joint of [
      "footLeft",
      "footRight",
      "ankleLeft",
      "ankleRight",
      "kneeLeft",
      "kneeRight",
      "hipLeft",
      "hipRight",
      "torsoBottom",
      "torsoTop",
      "head",
    ] as const) {
      expect(female[joint].x).toBeCloseTo(male[joint].x);
      expect(female[joint].y).toBeCloseTo(male[joint].y);
      expect(female[joint].z).toBeCloseTo(male[joint].z);
    }
  });
});
