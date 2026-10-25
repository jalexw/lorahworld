import { describe, expect, test } from "bun:test";
import { flameProfile, flameProfileRadius, getFlameGeometry } from "./torch-flame-geometry";

describe("torch flame geometry", () => {
  test("a teardrop: closed at the base, widest low down, drawn to a point", () => {
    expect(flameProfileRadius(0, 0.08)).toBeCloseTo(0, 9);
    expect(flameProfileRadius(1, 0.08)).toBeCloseTo(0, 9);
    const widest = Math.max(...Array.from({ length: 101 }, (_, i) => flameProfileRadius(i / 100, 0.08)));
    expect(widest).toBeCloseTo(0.08, 3);
    expect(flameProfileRadius(0.3, 0.08)).toBeGreaterThan(flameProfileRadius(0.7, 0.08));
  });

  test("the profile climbs from base to tip within the flame's size", () => {
    const profile = flameProfile(0.08, 0.2);
    expect(profile[0]!.y).toBe(0);
    expect(profile[profile.length - 1]!.y).toBeCloseTo(0.2, 9);
    for (const point of profile) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(0.08 + 1e-9);
    }
  });

  test("every torch shares one geometry per flame size", () => {
    expect(getFlameGeometry(0.08, 0.2)).toBe(getFlameGeometry(0.08, 0.2));
    expect(getFlameGeometry(0.05, 0.12)).not.toBe(getFlameGeometry(0.08, 0.2));
  });
});
