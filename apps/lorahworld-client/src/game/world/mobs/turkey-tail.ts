// turkey-tail.ts
//
// The turkey's tail fan as one vertex-coloured geometry: a half-wheel of
// feathers spread behind it, each barred with a dark band near its end
// and tipped pale, merged so the whole fan is a single draw call rather
// than a mesh per feather. Pure three.js geometry, unit tested; the model
// folds and spreads the fan by scaling it.

import { BoxGeometry, BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintGeometry } from "../blocks/paint-geometry";
import type { ITurkeyPalette } from "./animal-palettes";

/** How many feathers make the fan. */
export const TURKEY_TAIL_FEATHERS = 11 as const satisfies number;
/** How far either side of upright the outermost feathers spread (radians). */
export const TURKEY_TAIL_SPREAD = 1.35 as const satisfies number;
/** A feather's length from the fan's pivot, and its width. */
export const TURKEY_TAIL_FEATHER_LENGTH = 0.4 as const satisfies number;
const FEATHER_WIDTH = 0.085;
const FEATHER_THICKNESS = 0.018;

/** Where along a feather (fractions of its length) the band starts and the tip starts. */
const FEATHER_SECTIONS = [
  { from: 0, to: 0.66, color: "tail" },
  { from: 0.66, to: 0.84, color: "tailBand" },
  { from: 0.84, to: 1, color: "tailTip" },
] as const satisfies readonly { from: number; to: number; color: keyof ITurkeyPalette }[];

/** The angle (radians, 0 upright, positive towards +x) of each feather, outermost first. */
export function turkeyTailFeatherAngles(): number[] {
  return Array.from(
    { length: TURKEY_TAIL_FEATHERS },
    (_, index) => -TURKEY_TAIL_SPREAD + (2 * TURKEY_TAIL_SPREAD * index) / (TURKEY_TAIL_FEATHERS - 1),
  );
}

/**
 * The spread fan, pivoting at the origin (where it meets the turkey's
 * rump) in the x-y plane, so it faces backwards along -z; feathers
 * alternate a hair forward and back so neighbours never z-fight.
 */
export function createTurkeyTailFanGeometry(palette: ITurkeyPalette): BufferGeometry {
  const parts: BufferGeometry[] = [];
  turkeyTailFeatherAngles().forEach((angle, index) => {
    for (const section of FEATHER_SECTIONS) {
      const length = (section.to - section.from) * TURKEY_TAIL_FEATHER_LENGTH;
      const piece = new BoxGeometry(FEATHER_WIDTH, length, FEATHER_THICKNESS).toNonIndexed();
      piece.translate(
        0,
        (section.from * TURKEY_TAIL_FEATHER_LENGTH) + length / 2,
        (index % 2) * FEATHER_THICKNESS,
      );
      piece.rotateZ(-angle);
      parts.push(paintGeometry(piece, palette[section.color]));
    }
  });
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge turkey tail fan geometries");
  }
  parts.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const tailFanGeometries = new Map<ITurkeyPalette, BufferGeometry>();

/**
 * The fan in a palette, built once per plumage and shared by every turkey
 * wearing it (like the block shapes' geometries, never disposed).
 */
export function getTurkeyTailFanGeometry(palette: ITurkeyPalette): BufferGeometry {
  let geometry = tailFanGeometries.get(palette);
  if (!geometry) {
    geometry = createTurkeyTailFanGeometry(palette);
    tailFanGeometries.set(palette, geometry);
  }
  return geometry;
}
