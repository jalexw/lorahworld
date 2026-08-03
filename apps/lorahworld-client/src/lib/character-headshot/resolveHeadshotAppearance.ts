import {
  DefaultCharacterAppearance,
  validEyeTypes,
  validHairTypes,
  type EyeType,
  type HairStyle,
  type PlayerAppearanceDefinition,
} from "@lorahworld/common/player";
import { normalizeHexColor } from "./headshot-colors";

/**
 * The subset of a character's appearance a headshot can actually show, with
 * every optional field resolved and every scale clamped to a range the small
 * canvas can lay out.
 *
 * Fields below the shoulders (pants, shoes) are deliberately dropped: they are
 * invisible in a headshot, so leaving them out means two characters that only
 * differ below the waist share one rendered (and cached) image.
 */
export interface ResolvedHeadshotAppearance {
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  eyeColor: string;
  eyeType: EyeType;
  eyeSize: number;
  headScale: number;
  bodyScale: number;
  shirtColor: string;
  hasGlasses: boolean;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }
  return Math.max(min, Math.min(max, value));
}

function resolveHairStyle(value: string | undefined): HairStyle {
  return (validHairTypes as readonly string[]).includes(value ?? "")
    ? (value as HairStyle)
    : DefaultCharacterAppearance.hairStyle;
}

function resolveEyeType(value: string | undefined): EyeType {
  return (validEyeTypes as readonly string[]).includes(value ?? "")
    ? (value as EyeType)
    : DefaultCharacterAppearance.eyeType;
}

/**
 * Appearances reach the client over the socket, so every field is treated as
 * untrusted here: unknown styles and malformed colours fall back to the
 * default appearance instead of producing a broken headshot.
 */
export function resolveHeadshotAppearance(
  appearance: PlayerAppearanceDefinition,
): ResolvedHeadshotAppearance {
  // Key order is fixed by this literal, so JSON.stringify of the result is a
  // stable cache key for the rendered image.
  return {
    skinColor: normalizeHexColor(
      appearance.skinColor,
      DefaultCharacterAppearance.skinColor,
    ),
    hairColor: normalizeHexColor(
      appearance.hairColor,
      DefaultCharacterAppearance.hairColor,
    ),
    hairStyle: resolveHairStyle(appearance.hairStyle),
    eyeColor: normalizeHexColor(
      appearance.eyeColor,
      DefaultCharacterAppearance.eyeColor,
    ),
    eyeType: resolveEyeType(appearance.eyeType),
    eyeSize: clamp(appearance.eyeSize ?? 1, 0.5, 2),
    headScale: clamp(appearance.headScale ?? 1, 0.6, 1.35),
    bodyScale: clamp(appearance.bodyScale ?? 1, 0.6, 1.4),
    shirtColor: normalizeHexColor(
      appearance.shirtColor,
      DefaultCharacterAppearance.shirtColor,
    ),
    hasGlasses: appearance.hasGlasses === true,
  };
}

export default resolveHeadshotAppearance;
