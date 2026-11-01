/**
 * The face a character can tune in the editor beyond the eyes: the shape
 * of the mouth and how much it smiles, the nose and its size, the chin, the
 * ears, how
 * prominent the cheekbones are, how far apart the eyes sit, how rosy the
 * cheeks are and how freckled. Each style
 * id is drawn by the client's face registries (`game/character/
 * CharacterModel/face/`), whose `Record` types keep them exhaustive — an id
 * added here is a client type error until it has geometry.
 *
 * Ids are persisted in saved characters, so never rename or remove one.
 */

export const validMouthStyles = [
  "lips",
  "grin",
  "open",
  "smirk",
  "cat",
  "cheeky",
] as const satisfies readonly string[];

export type MouthStyle = (typeof validMouthStyles)[number];

export const validNoseStyles = [
  "button",
  "pointed",
  "broad",
  "upturned",
  "roman",
  "dot",
] as const satisfies readonly string[];

export type NoseStyle = (typeof validNoseStyles)[number];

export const validChinStyles = [
  "round",
  "pointed",
  "square",
  "cleft",
  "strong",
] as const satisfies readonly string[];

export type ChinStyle = (typeof validChinStyles)[number];

/**
 * The ears: `round` (the default), `pointed` (a little point at the top)
 * and `elf` (long, swept back to a fine point). Hair that hangs over the
 * ears hides them.
 */
export const validEarStyles = [
  "round",
  "pointed",
  "elf",
] as const satisfies readonly string[];

export type EarStyle = (typeof validEarStyles)[number];

/** The bounds and default of one of the face's numeric settings. */
export interface IFaceFeatureRange {
  readonly min: number;
  readonly max: number;
  readonly default: number;
}

/** How prominent the cheekbones are: 0 is soft, round cheeks; 1 is high and sculpted. */
export const CHEEKBONES_RANGE = {
  min: 0,
  max: 1,
  default: 0.15,
} as const satisfies IFaceFeatureRange;

/** How rosy the cheeks are: 0 is no blush at all, 1 a deep pink flush. */
export const BLUSH_RANGE = {
  min: 0,
  max: 1,
  default: 0.5,
} as const satisfies IFaceFeatureRange;

/** How freckled the cheeks are: 0 is no freckles at all, 1 a full dusting. */
export const FRECKLES_RANGE = {
  min: 0,
  max: 1,
  default: 0,
} as const satisfies IFaceFeatureRange;

/** How far apart the eyes sit, as a multiple of the usual spacing. */
export const EYE_SPACING_RANGE = {
  min: 0.85,
  max: 1.15,
  default: 1,
} as const satisfies IFaceFeatureRange;

/**
 * How the mouth's corners turn: -1 is a frown, 0 straight, 1 a broad smile.
 * Every mouth style bends with it.
 */
export const SMILE_RANGE = {
  min: -1,
  max: 1,
  default: 0.35,
} as const satisfies IFaceFeatureRange;

/** The nose's size, as a multiple of its style's usual size. */
export const NOSE_SIZE_RANGE = {
  min: 0.6,
  max: 1.4,
  default: 1,
} as const satisfies IFaceFeatureRange;

export const DEFAULT_MOUTH_STYLE = "lips" as const satisfies MouthStyle;
export const DEFAULT_NOSE_STYLE = "button" as const satisfies NoseStyle;
export const DEFAULT_CHIN_STYLE = "round" as const satisfies ChinStyle;
export const DEFAULT_EAR_STYLE = "round" as const satisfies EarStyle;

export function isMouthStyle(value: unknown): value is MouthStyle {
  return (
    typeof value === "string" &&
    (validMouthStyles as readonly string[]).includes(value)
  );
}

export function isNoseStyle(value: unknown): value is NoseStyle {
  return (
    typeof value === "string" &&
    (validNoseStyles as readonly string[]).includes(value)
  );
}

export function isChinStyle(value: unknown): value is ChinStyle {
  return (
    typeof value === "string" &&
    (validChinStyles as readonly string[]).includes(value)
  );
}

export function isEarStyle(value: unknown): value is EarStyle {
  return (
    typeof value === "string" &&
    (validEarStyles as readonly string[]).includes(value)
  );
}

/** Every face setting an appearance can carry, all optional. */
export interface TFaceFeaturesAppearance {
  readonly cheekbones?: number | undefined;
  readonly eyeSpacing?: number | undefined;
  readonly mouthStyle?: string | undefined;
  readonly smile?: number | undefined;
  readonly noseStyle?: string | undefined;
  readonly noseSize?: number | undefined;
  readonly chinStyle?: string | undefined;
  readonly earStyle?: string | undefined;
  readonly blush?: number | undefined;
  readonly freckles?: number | undefined;
}

/** A face with every setting filled in. */
export interface IFaceFeatures {
  readonly cheekbones: number;
  readonly eyeSpacing: number;
  readonly mouthStyle: MouthStyle;
  readonly smile: number;
  readonly noseStyle: NoseStyle;
  readonly noseSize: number;
  readonly chinStyle: ChinStyle;
  readonly earStyle: EarStyle;
  readonly blush: number;
  readonly freckles: number;
}

function clampToRange(value: number | undefined, range: IFaceFeatureRange): number {
  if (value === undefined || !Number.isFinite(value)) {
    return range.default;
  }
  return Math.min(range.max, Math.max(range.min, value));
}

/**
 * The face an appearance is drawn with: its own settings where it has them
 * (clamped to their ranges), the defaults elsewhere — so a character saved
 * before faces were tunable gets the default face.
 */
export function resolveFaceFeatures(
  appearance: TFaceFeaturesAppearance | null | undefined,
): IFaceFeatures {
  const mouthStyle: string | undefined = appearance?.mouthStyle;
  const noseStyle: string | undefined = appearance?.noseStyle;
  const chinStyle: string | undefined = appearance?.chinStyle;
  const earStyle: string | undefined = appearance?.earStyle;
  return {
    cheekbones: clampToRange(appearance?.cheekbones, CHEEKBONES_RANGE),
    eyeSpacing: clampToRange(appearance?.eyeSpacing, EYE_SPACING_RANGE),
    mouthStyle: isMouthStyle(mouthStyle) ? mouthStyle : DEFAULT_MOUTH_STYLE,
    smile: clampToRange(appearance?.smile, SMILE_RANGE),
    noseStyle: isNoseStyle(noseStyle) ? noseStyle : DEFAULT_NOSE_STYLE,
    noseSize: clampToRange(appearance?.noseSize, NOSE_SIZE_RANGE),
    chinStyle: isChinStyle(chinStyle) ? chinStyle : DEFAULT_CHIN_STYLE,
    earStyle: isEarStyle(earStyle) ? earStyle : DEFAULT_EAR_STYLE,
    blush: clampToRange(appearance?.blush, BLUSH_RANGE),
    freckles: clampToRange(appearance?.freckles, FRECKLES_RANGE),
  };
}
