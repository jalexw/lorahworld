import type {
  BodyType,
  ChinStyle,
  EyeType,
  HairStyle,
  MouthStyle,
  NoseStyle,
  EarStyle,
  RigStyleId,
} from "@lorahworld/common/player";
import {
  CHARACTER_HEIGHT_SCALE,
  BLUSH_RANGE,
  CHEEKBONES_RANGE,
  FRECKLES_RANGE,
  EYE_SPACING_RANGE,
  NOSE_SIZE_RANGE,
  SMILE_RANGE,
  rigStyleIds,
  validBodyTypes,
  validChinStyles,
  validEyeTypes,
  validHairTypes,
  validMouthStyles,
  validNoseStyles,
  validEarStyles,
} from "@lorahworld/common/player";

/**
 * The options the character editor offers for each part of an appearance:
 * the colour swatches its pickers suggest and the bounds of its sliders.
 *
 * They live here (rather than inline in the editor tabs) so the "Randomize
 * Character" button rolls appearances the editor's own controls can express —
 * adding a swatch or widening a slider changes both at once.
 */

export interface AppearanceNumericRange {
  min: number;
  max: number;
  step: number;
}

export const BODY_SCALE_RANGE = {
  min: 0.7,
  max: 1.3,
  step: 0.1,
} as const satisfies AppearanceNumericRange;

export const HEAD_SCALE_RANGE = {
  min: 0.8,
  max: 1.5,
  step: 0.1,
} as const satisfies AppearanceNumericRange;

export const EYE_SIZE_RANGE = {
  min: 0.5,
  max: 1.5,
  step: 0.1,
} as const satisfies AppearanceNumericRange;

/**
 * The face sliders' bounds come from the shared schema's (see common's
 * `face-features.ts`), so the editor can never offer a face the server
 * would refuse to save.
 *
 * Two stop short of the schema's top: the high, sculpted cheekbones and the
 * big noses past them are the villains' (the goblin's and evil wizard's
 * appearances use them to look mean), while a player's face stays soft and
 * round — and so does every randomized character, rolled on these sliders.
 */
export const PLAYER_CHEEKBONES_MAX: number = 0.5;
export const PLAYER_NOSE_SIZE_MAX: number = 1.1;

export const CHEEKBONES_SLIDER = {
  min: CHEEKBONES_RANGE.min,
  max: Math.min(CHEEKBONES_RANGE.max, PLAYER_CHEEKBONES_MAX),
  step: 0.1,
} as const satisfies AppearanceNumericRange;

export const BLUSH_SLIDER = {
  min: BLUSH_RANGE.min,
  max: BLUSH_RANGE.max,
  step: 0.1,
} as const satisfies AppearanceNumericRange;

export const FRECKLES_SLIDER = {
  min: FRECKLES_RANGE.min,
  max: FRECKLES_RANGE.max,
  step: 0.1,
} as const satisfies AppearanceNumericRange;

export const EYE_SPACING_SLIDER = {
  min: EYE_SPACING_RANGE.min,
  max: EYE_SPACING_RANGE.max,
  step: 0.05,
} as const satisfies AppearanceNumericRange;

export const SMILE_SLIDER = {
  min: SMILE_RANGE.min,
  max: SMILE_RANGE.max,
  step: 0.1,
} as const satisfies AppearanceNumericRange;

export const NOSE_SIZE_SLIDER = {
  min: NOSE_SIZE_RANGE.min,
  max: Math.min(NOSE_SIZE_RANGE.max, PLAYER_NOSE_SIZE_MAX),
  step: 0.1,
} as const satisfies AppearanceNumericRange;

/**
 * The height slider's bounds come from the shared schema's bounds, so the
 * editor can never offer a height the server would refuse to save.
 */
export const CHARACTER_HEIGHT_RANGE = {
  min: CHARACTER_HEIGHT_SCALE.min,
  max: CHARACTER_HEIGHT_SCALE.max,
  step: 0.05,
} as const satisfies AppearanceNumericRange;

export const SKIN_COLOR_PRESETS: readonly string[] = [
  "#fdbcb4",
  "#f3d5ab",
  "#ddb896",
  "#ba9882",
  "#8d5524",
];

export const EYE_COLOR_PRESETS: readonly string[] = [
  "#3b82f6",
  "#6b4423",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#ef4444",
];

export const HAIR_COLOR_PRESETS: readonly string[] = [
  "#8b4513",
  "#5a3a1e",
  "#000000",
  "#f5d76e",
  "#d4a24c",
  "#fbbf24",
  "#ef4444",
  "#8b5cf6",
];

export const SHIRT_COLOR_PRESETS: readonly string[] = [
  "#ef4444",
  "#3b82f6",
  "#5a78c8",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
];

export const PANTS_COLOR_PRESETS: readonly string[] = [
  "#3b82f6",
  "#1f2937",
  "#8b4513",
  "#4b3022",
  "#10b981",
  "#6b7280",
];

export const SHOE_COLOR_PRESETS: readonly string[] = [
  "#1f2937",
  "#8b4513",
  "#dc2626",
  "#ffffff",
  "#6b7280",
];

export const HAIR_STYLE_OPTIONS: readonly HairStyle[] = validHairTypes;
export const EYE_TYPE_OPTIONS: readonly EyeType[] = validEyeTypes;
export const BODY_TYPE_OPTIONS: readonly BodyType[] = validBodyTypes;
/** The builds (rig styles) the "Body" tab offers, classic first. */
export const RIG_STYLE_OPTIONS: readonly RigStyleId[] = rigStyleIds;
export const MOUTH_STYLE_OPTIONS: readonly MouthStyle[] = validMouthStyles;
export const NOSE_STYLE_OPTIONS: readonly NoseStyle[] = validNoseStyles;
export const CHIN_STYLE_OPTIONS: readonly ChinStyle[] = validChinStyles;
export const EAR_STYLE_OPTIONS: readonly EarStyle[] = validEarStyles;
