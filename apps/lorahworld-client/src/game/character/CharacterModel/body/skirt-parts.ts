import type { BufferGeometry } from "three";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import { getHemDepthBelowHips, type SkirtStyle } from "@/game/equipment/legwear-styles";
import { createTorsoRings, createTorsoShapeInput } from "./torso-profile";
import { createSkirtProfile, type SkirtProfile } from "./skirt-profile";
import { createSkirtShellGeometry, SKIRT_THICKNESS } from "./skirt-geometry";
import { createSkirtSkin, type ISkirtSkin } from "./skirt-pose";

/** How tall each ring of the skirt is, roughly (rig units). */
const SKIRT_ROW_HEIGHT: number = 0.035;
/** How far outside the cloth a hem trim sits. */
const HEM_TRIM_OFFSET: number = 0.005;
/** How far down the thigh the cloth takes to be carried fully by the legs. */
const CARRIED_FROM_THIGH_SHARE: number = 0.6;

/** One mesh of a skirt and the skin that swings it with the legs. */
export interface ISkirtPart {
  readonly geometry: BufferGeometry;
  readonly skin: ISkirtSkin;
}

export interface ISkirtParts {
  /** The cloth: a closed shell from the waistband to the hem. */
  readonly cloth: ISkirtPart;
  /** A band round the hem in a darker shade, for a style with one. */
  readonly trim: ISkirtPart | null;
  /** The rig's thigh length, which the pose measures the legs by. */
  readonly thighLength: number;
  readonly profile: SkirtProfile;
}

/**
 * Everything a worn skirt is drawn with on one rig: its profile off the
 * wearer's own torso (so it hangs from their waistband, over their hips),
 * its hem placed down their legs, and its meshes with their skins.
 */
export function createSkirtParts(
  shape: IPlayerModelShape,
  bodyType: BodyType,
  bodyScale: number,
  style: SkirtStyle,
  outset: number = 0,
): ISkirtParts {
  const input = createTorsoShapeInput(shape, bodyType);
  const thighLength: number = shape.hipRight.y - shape.kneeRight.y;
  const shinLength: number = shape.kneeRight.y - shape.ankleRight.y;
  const profile: SkirtProfile = createSkirtProfile({
    rings: createTorsoRings(input),
    bodyScale,
    top: input.length * shape.rig.torso.profile[bodyType].waistband,
    hemDepth: getHemDepthBelowHips(style.hem, thighLength, shinLength),
    flare: style.flare,
    ripples: style.ripples,
    hipJointX: input.hipJointX,
    thighRadius: input.thighRadius,
    outset,
  });
  const carriedFrom: number = thighLength * CARRIED_FROM_THIGH_SHARE;
  const rows: number = Math.max(6, Math.ceil((profile.top - profile.hem) / SKIRT_ROW_HEIGHT));
  const cloth: BufferGeometry = createSkirtShellGeometry(profile, {
    fromY: profile.hem,
    toY: profile.top,
    rows,
    thickness: SKIRT_THICKNESS,
  });
  const trimHeight: number = Math.min(style.hemTrim ?? 0, (profile.top - profile.hem) / 3);
  const trim: BufferGeometry | null =
    trimHeight > 0
      ? createSkirtShellGeometry(profile, {
          fromY: profile.hem,
          toY: profile.hem + trimHeight,
          rows: 2,
          offset: HEM_TRIM_OFFSET,
        })
      : null;
  return {
    cloth: { geometry: cloth, skin: createSkirtSkin(cloth, carriedFrom) },
    trim: trim ? { geometry: trim, skin: createSkirtSkin(trim, carriedFrom) } : null,
    thighLength,
    profile,
  };
}
