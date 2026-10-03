import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createBlushGeometry } from "./blush-geometry";
import { conformToFace } from "./conform-to-face";
import { createFreckleGeometry } from "./freckle-geometry";
import { BROW_LIFT, createFaceLayout, MOUTH_Y, type FaceLayout, type FaceLayoutInput } from "./face-layout";
import { fieldNormal } from "./head-surface";
import { createHeadGeometry } from "./head-geometry";
import { MOUTH_STYLE_REGISTRY, type MouthPart } from "./mouth-styles";
import type { Vec3 } from "./sdf";
import { createTaperedTubeGeometry } from "./tube-geometry";

/**
 * Everything drawn for one face, in head space: the sculpted head (nose
 * and chin included), both brows as one geometry, the mouth's parts and
 * the cheeks' blush and freckles wrapped onto the face — plus the layout the eyes and glasses are hung
 * from. Built once per distinct face (see `useFaceModel`).
 */
export interface FaceModel {
  readonly layout: FaceLayout;
  readonly headGeometry: BufferGeometry;
  readonly browGeometry: BufferGeometry;
  readonly mouthParts: readonly MouthPart[];
  /** Both cheeks' blush (drawn as strongly as the appearance's `blush`). */
  readonly blushGeometry: BufferGeometry;
  /** Both cheeks' freckles (drawn as strongly as the appearance's `freckles`). */
  readonly frecklesGeometry: BufferGeometry;
}

/** The brow's thickness from its inner end (t = 0) to its tail. */
function browRadius(t: number): number {
  return 0.018 - 0.008 * t * t;
}

const BROW_FLATTEN: number = 0.5;

function createBrowGeometry(layout: FaceLayout): BufferGeometry {
  const middle: Vec3 = layout.rightBrow[Math.floor(layout.rightBrow.length / 2)]!;
  const normal = fieldNormal(layout.head.field, middle[0], middle[1], middle[2] - BROW_LIFT);
  const right = createTaperedTubeGeometry(layout.rightBrow, {
    radius: browRadius,
    flatten: BROW_FLATTEN,
    flattenAlong: normal,
    lengthSegments: 16,
  });
  const left = createTaperedTubeGeometry(
    layout.rightBrow.map(([x, y, z]): Vec3 => [-x, y, z]),
    {
      radius: browRadius,
      flatten: BROW_FLATTEN,
      flattenAlong: [-normal[0], normal[1], normal[2]],
      lengthSegments: 16,
    },
  );
  const merged = mergeGeometries([right, left], false);
  right.dispose();
  left.dispose();
  if (!merged) {
    throw new Error("Failed to merge the brows!");
  }
  return merged;
}

export function createFaceModel(input: FaceLayoutInput): FaceModel {
  const layout: FaceLayout = createFaceLayout(input);
  const mouthParts: MouthPart[] = MOUTH_STYLE_REGISTRY[input.features.mouthStyle]
    .build(input.features.smile)
    .map((part: MouthPart): MouthPart => ({
      color: part.color,
      geometry: conformToFace(part.geometry, 0, MOUTH_Y, layout.surfaceZ),
    }));
  return {
    layout,
    headGeometry: createHeadGeometry(layout.head.field),
    browGeometry: createBrowGeometry(layout),
    mouthParts,
    blushGeometry: createBlushGeometry(layout),
    frecklesGeometry: createFreckleGeometry(layout),
  };
}

export function disposeFaceModel(model: FaceModel): void {
  model.headGeometry.dispose();
  model.browGeometry.dispose();
  model.blushGeometry.dispose();
  model.frecklesGeometry.dispose();
  for (const part of model.mouthParts) {
    part.geometry.dispose();
  }
}

/** A key equal for exactly the inputs that build the same face. */
export function faceModelKey(input: FaceLayoutInput): string {
  const { features } = input;
  return [
    input.eyeType,
    input.eyeSize.toFixed(3),
    features.chinStyle,
    features.cheekbones.toFixed(3),
    features.eyeSpacing.toFixed(3),
    features.mouthStyle,
    features.smile.toFixed(3),
    features.noseStyle,
    features.noseSize.toFixed(3),
  ].join("|");
}
