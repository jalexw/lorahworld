import type { BufferGeometry } from "three";
import type { BodyType, IPlayerModelShape } from "@lorahworld/common/player";
import { getHemDepthBelowHips, type SkirtStyle } from "@/game/equipment/legwear-styles";
import { createTorsoRings, createTorsoShapeInput } from "./torso-profile";
import { createSkirtProfile, type SkirtProfile } from "./skirt-profile";
import { createSkirtShellGeometry, SKIRT_THICKNESS } from "./skirt-geometry";
import { createSkirtSkin, type ISkirtSkin } from "./skirt-pose";
import { coverSkirtProfile, createSkirtTiers, type ISkirtTiers } from "./skirt-tiers";

/** How tall each ring of the skirt is, roughly (rig units). */
const SKIRT_ROW_HEIGHT: number = 0.035;
/** How far outside the cloth a hem trim sits. */
const HEM_TRIM_OFFSET: number = 0.005;
/**
 * How far above the waistband a hem worn over another skirt starts, so the
 * skirt under it never peeks out at the seam between bodice and skirt.
 */
const OVER_SKIRT_TOP_RAISE: number = 0.03;
/** How far down the thigh the cloth takes to be carried fully by the legs. */
const CARRIED_FROM_THIGH_SHARE: number = 0.6;

/** One mesh of a skirt and the skin that swings it with the legs. */
export interface ISkirtPart {
  readonly geometry: BufferGeometry;
  readonly skin: ISkirtSkin;
}

export interface ISkirtParts {
  /**
   * The cloth: a closed shell from the waistband to the hem — or, for a
   * tiered skirt, one per tier, top first, each from its seam to its hem.
   */
  readonly cloth: readonly ISkirtPart[];
  /** A band round the hem in a darker shade, for a style with one. */
  readonly trim: ISkirtPart | null;
  /** The rig's thigh length, which the pose measures the legs by. */
  readonly thighLength: number;
  readonly profile: SkirtProfile;
  /** How far the cloth reaches outside `profile` at a height (ripples, tiers). */
  readonly reach: (y: number) => number;
}

/** The skirt worn under a piece's hem, which the hem hangs out over. */
export interface ISkirtUnder {
  readonly style: SkirtStyle;
  /** How far outside the under skirt's cloth the hem keeps. */
  readonly clearance: number;
}

/**
 * Everything a worn skirt is drawn with on one rig: its profile off the
 * wearer's own torso (so it hangs from their waistband, over their hips) —
 * out over the skirt worn `under` it, for a dress's or a robe's hem —, its
 * hem placed down their legs, its tiers, and its meshes with their skins.
 */
export function createSkirtParts(
  shape: IPlayerModelShape,
  bodyType: BodyType,
  bodyScale: number,
  style: SkirtStyle,
  outset: number = 0,
  under: ISkirtUnder | null = null,
): ISkirtParts {
  const input = createTorsoShapeInput(shape, bodyType);
  const thighLength: number = shape.hipRight.y - shape.kneeRight.y;
  const shinLength: number = shape.kneeRight.y - shape.ankleRight.y;
  const rings = createTorsoRings(input);
  const waistband: number = input.length * shape.rig.torso.profile[bodyType].waistband;
  const profileOf = (cut: SkirtStyle, out: number, raise: number): SkirtProfile =>
    createSkirtProfile({
      rings,
      bodyScale,
      top: waistband + raise,
      hemDepth: getHemDepthBelowHips(cut.hem, thighLength, shinLength),
      flare: cut.flare,
      ripples: cut.ripples,
      hipJointX: input.hipJointX,
      thighRadius: input.thighRadius,
      outset: out,
    });
  let profile: SkirtProfile = profileOf(style, outset, under ? OVER_SKIRT_TOP_RAISE : 0);
  if (under) {
    const underProfile: SkirtProfile = profileOf(under.style, 0, 0);
    const underTiers: ISkirtTiers = createSkirtTiers(underProfile, under.style);
    profile = coverSkirtProfile(profile, underProfile, (y) => underTiers.reach(y) + under.clearance);
  }
  const { tiers, reach }: ISkirtTiers = createSkirtTiers(profile, style);
  const carriedFrom: number = thighLength * CARRIED_FROM_THIGH_SHARE;
  const part = (geometry: BufferGeometry): ISkirtPart => ({
    geometry,
    skin: createSkirtSkin(geometry, carriedFrom),
  });
  const cloth: ISkirtPart[] = tiers.map((tier: SkirtProfile) =>
    part(
      createSkirtShellGeometry(tier, {
        fromY: tier.hem,
        toY: tier.top,
        rows: Math.max(tiers.length > 1 ? 3 : 6, Math.ceil((tier.top - tier.hem) / SKIRT_ROW_HEIGHT)),
        thickness: SKIRT_THICKNESS,
      }),
    ),
  );
  const lowest: SkirtProfile = tiers[tiers.length - 1]!;
  const trimHeight: number = Math.min(style.hemTrim ?? 0, (lowest.top - lowest.hem) / 3);
  const trim: BufferGeometry | null =
    trimHeight > 0
      ? createSkirtShellGeometry(lowest, {
          fromY: lowest.hem,
          toY: lowest.hem + trimHeight,
          rows: 2,
          offset: HEM_TRIM_OFFSET,
        })
      : null;
  return {
    cloth,
    trim: trim ? part(trim) : null,
    thighLength,
    profile,
    reach,
  };
}
