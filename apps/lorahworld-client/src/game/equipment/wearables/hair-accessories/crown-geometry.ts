import {
  BufferGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  OctahedronGeometry,
  Shape,
  SphereGeometry,
  Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * The princess crown, in its own frame (head space, its base ring level at
 * y = 0 round the head's axis; `PrincessCrownModel` lifts it onto the
 * hair): a gold band, five pointed peaks rising from it with a pearl on
 * each tip, and a ruby on the band at the front with little gems at the
 * foot of each peak.
 */
export const CROWN_RADIUS: number = 0.34;
export const CROWN_BAND_HEIGHT: number = 0.1;
export const CROWN_BAND_THICKNESS: number = 0.022;
export const CROWN_PEAK_HEIGHT: number = 0.17;
const CROWN_PEAK_WIDTH: number = 0.2;
export const CROWN_PEARL_RADIUS: number = 0.032;
const CROWN_PEAKS: number = 5;
/** How far into the hair the band settles below where it first touches. */
export const CROWN_SINK: number = 0.015;
/** The crown's highest point above its base: a pearl's top. */
export const CROWN_HEIGHT: number = CROWN_BAND_HEIGHT + CROWN_PEAK_HEIGHT + CROWN_PEARL_RADIUS * 1.6;

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(
    parts.map((part) => {
      part.deleteAttribute("uv");
      return part.index ? part.toNonIndexed() : part;
    }),
    false,
  );
  if (!merged) {
    throw new Error("Failed to merge the crown's geometry!");
  }
  return merged;
}

/** Each peak's angle round the crown, the first at the front. */
export function crownPeakAngles(): number[] {
  return Array.from({ length: CROWN_PEAKS }, (_, index) => (index / CROWN_PEAKS) * Math.PI * 2);
}

/** The gold: the band (a solid ring, turned) and the peaks standing on it. */
export function createCrownGoldGeometry(): BufferGeometry {
  const inner: number = CROWN_RADIUS;
  const outer: number = CROWN_RADIUS + CROWN_BAND_THICKNESS;
  const band = new LatheGeometry(
    [
      new Vector2(inner, 0),
      new Vector2(outer, 0),
      new Vector2(outer + 0.006, CROWN_BAND_HEIGHT * 0.5),
      new Vector2(outer, CROWN_BAND_HEIGHT),
      new Vector2(inner, CROWN_BAND_HEIGHT),
      new Vector2(inner, 0),
    ],
    40,
  );
  const parts: BufferGeometry[] = [band];
  for (const angle of crownPeakAngles()) {
    const outline = new Shape();
    const half: number = CROWN_PEAK_WIDTH / 2;
    outline.moveTo(-half, 0);
    outline.quadraticCurveTo(-half * 0.25, CROWN_PEAK_HEIGHT * 0.35, 0, CROWN_PEAK_HEIGHT);
    outline.quadraticCurveTo(half * 0.25, CROWN_PEAK_HEIGHT * 0.35, half, 0);
    outline.closePath();
    const peak = new ExtrudeGeometry(outline, { depth: CROWN_BAND_THICKNESS * 0.8, bevelEnabled: false, curveSegments: 6 });
    peak.translate(0, CROWN_BAND_HEIGHT - 0.01, CROWN_RADIUS + CROWN_BAND_THICKNESS * 0.1);
    peak.rotateY(angle);
    parts.push(peak);
  }
  return merge(parts);
}

/** The pearls on the peaks' tips. */
export function createCrownPearlGeometry(): BufferGeometry {
  return merge(
    crownPeakAngles().map((angle) => {
      const pearl = new SphereGeometry(CROWN_PEARL_RADIUS, 10, 8);
      pearl.translate(0, CROWN_BAND_HEIGHT + CROWN_PEAK_HEIGHT, CROWN_RADIUS + CROWN_BAND_THICKNESS * 0.5);
      pearl.rotateY(angle);
      return pearl;
    }),
  );
}

/** The ruby at the front of the band, and a little gem below every other peak. */
export function createCrownGemGeometry(): BufferGeometry {
  return merge(
    crownPeakAngles().map((angle, index) => {
      const gem = new OctahedronGeometry(index === 0 ? 0.045 : 0.026, 0);
      gem.scale(1, 1.25, 0.6);
      gem.translate(0, CROWN_BAND_HEIGHT * 0.5, CROWN_RADIUS + CROWN_BAND_THICKNESS + 0.008);
      gem.rotateY(angle);
      return gem;
    }),
  );
}
