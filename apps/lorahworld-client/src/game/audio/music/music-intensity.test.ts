import { describe, expect, test } from "bun:test";
import { MUSIC_TIER_THRESHOLDS, resolveMusicTier, stepMusicIntensity } from "./music-intensity";

function run(from: number, target: number, seconds: number): number {
  let intensity: number = from;
  for (let t = 0; t < seconds; t += 1 / 60) {
    intensity = stepMusicIntensity(intensity, target, 1 / 60);
  }
  return intensity;
}

describe("the music's intensity", () => {
  test("a fight lifts it to battle within a second or so", () => {
    expect(run(0, 1, 1)).toBeGreaterThan(MUSIC_TIER_THRESHOLDS.battle.enter);
  });

  test("it lets go slowly: still stirring a while after the fight", () => {
    const after = run(1, 0, 6);
    expect(after).toBeLessThan(MUSIC_TIER_THRESHOLDS.battle.leave);
    expect(after).toBeGreaterThan(MUSIC_TIER_THRESHOLDS.stirring.leave);
    expect(run(1, 0, 20)).toBeLessThan(MUSIC_TIER_THRESHOLDS.stirring.leave);
  });

  test("it never leaves [0, 1], and a frozen frame changes nothing", () => {
    expect(stepMusicIntensity(0.5, 4, 100)).toBeCloseTo(1, 9);
    expect(stepMusicIntensity(0.5, -1, 100)).toBeCloseTo(0, 6);
    expect(stepMusicIntensity(0.5, -1, 100)).toBeGreaterThanOrEqual(0);
    expect(stepMusicIntensity(0.5, 1, 0)).toBe(0.5);
  });

  test("the tier holds inside each threshold's band", () => {
    expect(resolveMusicTier("calm", 0.25)).toBe("calm");
    expect(resolveMusicTier("stirring", 0.25)).toBe("stirring");
    expect(resolveMusicTier("calm", 0.31)).toBe("stirring");
    expect(resolveMusicTier("stirring", 0.6)).toBe("stirring");
    expect(resolveMusicTier("battle", 0.6)).toBe("battle");
    expect(resolveMusicTier("battle", 0.5)).toBe("stirring");
    expect(resolveMusicTier("calm", 0.9)).toBe("battle");
    expect(resolveMusicTier("battle", 0.1)).toBe("calm");
  });
});
