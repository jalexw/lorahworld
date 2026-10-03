import { describe, expect, test } from "bun:test";
import { validBodyTypes } from "@lorahworld/common/player";
import { BODY_TYPE_FACE_STYLES, getBodyTypeFaceStyle } from "./body-type-face-style";
import { EYE_STYLES } from "../eye-style-registry";
import { EYE_RADIUS } from "../eye-layout";

describe("body type face styles", () => {
  test("every body type has one", () => {
    for (const bodyType of validBodyTypes) {
      expect(getBodyTypeFaceStyle(bodyType)).toBe(BODY_TYPE_FACE_STYLES[bodyType]);
    }
  });

  test("a boy's face blushes more faintly and sparkles less than a girl's", () => {
    const male = BODY_TYPE_FACE_STYLES.male;
    const female = BODY_TYPE_FACE_STYLES.female;
    expect(male.blushStrength).toBeLessThan(female.blushStrength);
    expect(male.blushStrength).toBeGreaterThan(0);
    expect(male.highlights.length).toBeLessThan(female.highlights.length);
    expect(male.highlights[0].radius).toBeLessThan(female.highlights[0].radius);
  });

  test("every catchlight sits on the iris, clear of an open eye's lid", () => {
    const irisReach: number = Math.min(
      ...EYE_STYLES.filter((style) => style.iris).map((style) => {
        const geometry = style.iris!.getGeometry();
        geometry.computeBoundingBox();
        return geometry.boundingBox!.max.x;
      }),
    );
    for (const style of Object.values(BODY_TYPE_FACE_STYLES)) {
      for (const highlight of style.highlights) {
        expect(Math.hypot(highlight.x, highlight.y) + highlight.radius).toBeLessThan(irisReach);
        expect(highlight.y + highlight.radius).toBeLessThan(0.7 * EYE_RADIUS);
      }
    }
  });
});
