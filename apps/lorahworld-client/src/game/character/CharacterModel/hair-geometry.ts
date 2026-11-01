/**
 * Building blocks for the hair styles in `hair-styles/` (re-exported by
 * `hair-style-registry.ts`).
 *
 * This module is only a barrel. The pieces live in `hair-geometry/`:
 * `head-space.ts` (the frame styles are authored in), `hairline.ts`
 * (hairlines and shell radius profiles), `solid-sheet.ts` (the slab builder
 * shells and skirts share), `shell.ts`, `skirt.ts`, `strands.ts` (rings,
 * clumps, spikes, strands), `tail.ts` (beads along a spline), `lock.ts` (a
 * smooth tapered tube along a spline), the locks most styles are made of —
 * `parting.ts` (where they grow from), `lock-path.ts` (where they lie),
 * `ribbon.ts` (one lock's flattened, tapering tube) and `lock-cap.ts`
 * (layers of them over `lock-underlayer.ts`'s shadowed under-layer) and
 * `tail-bundle.ts` (a ponytail as locks wound round a core) —, `shade.ts` (the per-vertex
 * shading the hair material multiplies the hair colour by) and `merge.ts`.
 */
export {
  HEAD_RADIUS,
  HAIR_CAP_RADIUS,
  HAIR_INNER_RADIUS,
  UP,
  degrees,
  headDirection,
  signedAngleFromFace,
  angleFromFace,
  horizontalDirection,
  mirrorX,
} from "./hair-geometry/head-space";

export type { Keyframe, Hairline, ShellRadius } from "./hair-geometry/hairline";
export {
  interpolateKeyframes,
  createSymmetricHairline,
  createAsymmetricHairline,
  NATURAL_HAIRLINE,
  constantRadius,
  domedRadius,
  fadedRadius,
} from "./hair-geometry/hairline";

export type { HairShellOptions } from "./hair-geometry/shell";
export { createHairShellGeometry } from "./hair-geometry/shell";

export type { HairSkirtOptions } from "./hair-geometry/skirt";
export { createHairSkirtGeometry } from "./hair-geometry/skirt";

export type { HairRing } from "./hair-geometry/strands";
export {
  forEachRingDirection,
  createHairClumpGeometry,
  createHairSpikeGeometry,
  createHairStrandGeometry,
} from "./hair-geometry/strands";

export {
  createHairTailGeometry,
  createShapedHairTailGeometry,
  sampleHairCurve,
} from "./hair-geometry/tail";

export { createHairLockGeometry } from "./hair-geometry/lock";

export type { HairParting } from "./hair-geometry/parting";
export {
  hairWhorl,
  CROWN_WHORL,
  CENTRE_PARTING,
  partingRoot,
  slerpDirections,
} from "./hair-geometry/parting";

export type { HairLockCurtain, HairLockPath } from "./hair-geometry/lock-path";
export { lockPoint, lockHangs, lockThicknessAt, LOCK_MIN_RADIUS } from "./hair-geometry/lock-path";

export type { HairRibbonSample } from "./hair-geometry/ribbon";
export { createHairRibbonGeometry } from "./hair-geometry/ribbon";

export type { HairLockCapOptions } from "./hair-geometry/lock-cap";
export { createHairLockCapGeometry } from "./hair-geometry/lock-cap";
export { createLockUnderlayer } from "./hair-geometry/lock-underlayer";

export type { HairTailBundleOptions } from "./hair-geometry/tail-bundle";
export { createHairTailBundleGeometry } from "./hair-geometry/tail-bundle";

export {
  FULL_SHADE,
  UNDERLAYER_SHADE,
  TIE_SHADE,
  shadeHairPart,
  ensureHairShade,
  lockShadeAlong,
  lockNoise,
  smoothRamp,
} from "./hair-geometry/shade";

export { mergeHairParts } from "./hair-geometry/merge";
