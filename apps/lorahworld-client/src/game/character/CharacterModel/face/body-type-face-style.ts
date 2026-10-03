import type { BodyType } from "@lorahworld/common/player";
import { EYE_HIGHLIGHTS, type EyeHighlight } from "../eye-style-registry";

/**
 * How a face is finished for each body type, on top of its appearance:
 * the masculine build draws its blush more faintly and its eyes with less
 * sparkle, so a boy's face reads boyish rather than doll-like even with
 * the same eye style and blush setting as a girl's.
 */
export interface BodyTypeFaceStyle {
  /** How strongly the blush is drawn, as a share of the appearance's `blush`. */
  readonly blushStrength: number;
  /** The catchlights on an iris eye (the first is the main one). */
  readonly highlights: readonly [EyeHighlight, ...EyeHighlight[]];
}

export const BODY_TYPE_FACE_STYLES: Readonly<Record<BodyType, BodyTypeFaceStyle>> = {
  female: {
    blushStrength: 1,
    highlights: EYE_HIGHLIGHTS,
  },
  male: {
    blushStrength: 0.55,
    // One smaller glint, where the girl's eyes sparkle twice
    highlights: [{ radius: 0.026, x: -0.042, y: 0.03 }],
  },
};

export function getBodyTypeFaceStyle(bodyType: BodyType): BodyTypeFaceStyle {
  return BODY_TYPE_FACE_STYLES[bodyType];
}
