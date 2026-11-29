import { describe, expect, test } from "bun:test";
import { SHEARING_REACH } from "@lorahworld/common/Combat";
import { isShearable, pickAimedShearableMob, type IShearableMobView } from "./shear-aim";
import { describeShearTarget } from "./shear-target-hint";

const sheep = (mob_id: string, x: number, extra: Partial<IShearableMobView> = {}): IShearableMobView => ({
  mob_id,
  mob_type_id: "sheep",
  position: [x, 0, 0],
  health: 14,
  ...extra,
});

/** Looking straight down +x from head height. */
const sight = { origin: [0, 0.8, 0] as const, direction: [1, 0, 0] as const, player: [0, 0, 0] as const };

describe("aiming the shears", () => {
  test("picks the nearest woolly sheep on the sight line within reach", () => {
    const near = sheep("near", 1.5);
    const far = sheep("far", 2.5);
    expect(pickAimedShearableMob({ ...sight, mobs: [far, near], blocked_at: null })).toBe(near);
  });

  test("skips shorn sheep, animals with no fleece, and anything out of reach or behind a wall", () => {
    expect(isShearable(sheep("a", 1, { shorn: true }))).toBe(false);
    expect(isShearable({ ...sheep("b", 1), mob_type_id: "deer" })).toBe(false);
    expect(pickAimedShearableMob({ ...sight, mobs: [sheep("shorn", 1.5, { shorn: true })], blocked_at: null })).toBeNull();
    expect(pickAimedShearableMob({ ...sight, mobs: [sheep("far", SHEARING_REACH + 1)], blocked_at: null })).toBeNull();
    expect(pickAimedShearableMob({ ...sight, mobs: [sheep("walled", 2)], blocked_at: 1 })).toBeNull();
  });

  test("the hint names the animal and the button", () => {
    expect(describeShearTarget("sheep", false)).toEqual({ title: "Sheep", action: "Right click to shear" });
    expect(describeShearTarget("sheep", true).action).toBe("Tap Use to shear");
  });
});
