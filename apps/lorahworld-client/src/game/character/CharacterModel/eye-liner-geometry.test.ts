import { describe, expect, test } from "bun:test";
import { Vector3 } from "three";
import { EYE_FRONT_Z, EYE_RADIUS } from "./eye-layout";
import { createEyeLinerGeometry, LINER_RADIUS, linerThickness } from "./eye-liner-geometry";
import { EYE_HIGHLIGHT_LIFT, EYE_STYLE_REGISTRY, EYE_STYLES } from "./eye-style-registry";

function vertices() {
  const geometry = createEyeLinerGeometry();
  const positions = geometry.getAttribute("position");
  const list: Vector3[] = [];
  for (let index = 0; index < positions.count; index++) {
    list.push(new Vector3().fromBufferAttribute(positions, index));
  }
  return list;
}

describe("the lashes eye style's liner", () => {
  test("only the lashes style draws a liner", () => {
    expect(EYE_STYLES.filter((style) => style.getLinerGeometry).map((style) => style.id)).toEqual([
      "lashes",
    ]);
    const lashes = EYE_STYLE_REGISTRY.lashes;
    expect(lashes.getLinerGeometry!()).toBe(lashes.getLinerGeometry!());
  });

  test("lines the top of the eye, over the eyeball and its catchlights, behind the eye's front", () => {
    const points = vertices();
    // Nearly all of it is on the top half of the eye
    const above: number = points.filter((point) => point.y > -0.03).length;
    expect(above / points.length).toBeGreaterThan(0.9);
    for (const point of points) {
      // Never inside the eyeball, iris or pupil (or under the catchlights'
      // lift on them), and never standing out past the plane the glasses
      // are fitted in front of
      expect(point.length()).toBeGreaterThan(EYE_RADIUS + 0.008);
      expect(point.z).toBeLessThan(EYE_FRONT_Z + EYE_HIGHLIGHT_LIFT);
    }
    expect(LINER_RADIUS).toBeGreaterThan(EYE_RADIUS + 0.008);
  });

  test("thickens toward the outer corner (+x), where the lashes flick out past the eye", () => {
    expect(linerThickness(0.2)).toBeGreaterThan(linerThickness(Math.PI / 2));
    expect(linerThickness(Math.PI / 2)).toBeGreaterThan(linerThickness(Math.PI));
    const points = vertices();
    const outermost: number = Math.max(...points.map((point) => point.x));
    const innermost: number = Math.min(...points.map((point) => point.x));
    expect(outermost).toBeGreaterThan(EYE_RADIUS);
    expect(outermost).toBeGreaterThan(-innermost + 0.02);
  });
});
