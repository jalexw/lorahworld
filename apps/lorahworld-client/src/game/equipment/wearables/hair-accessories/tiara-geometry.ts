import { BufferGeometry, ExtrudeGeometry, Shape, SphereGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { IBandPiece } from "./band-pieces";

/**
 * The jeweled tiara: a slim silver band over the head just behind the
 * hairline, leaning forward (`TIARA`), with an ornament standing up at its
 * front — a tall middle peak between two small ones, a heart-cut gem at its
 * heart and a little round gem on each side peak. The ornament is drawn in
 * its own frame: upright, facing +z, its foot on the band at the origin.
 */
export const TIARA: IBandPiece = {
  arc: { tilt: -0.5, reach: 0.95, clearance: 0.03 },
  band: { halfWidth: 0.022, halfThickness: 0.016 },
};

export const TIARA_ORNAMENT_HEIGHT: number = 0.2;
const ORNAMENT_HALF_WIDTH: number = 0.16;
const ORNAMENT_DEPTH: number = 0.018;
const HEART_SIZE: number = 0.075;
export const TIARA_HEART_Y: number = 0.075;

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(
    parts.map((part) => {
      part.deleteAttribute("uv");
      return part.index ? part.toNonIndexed() : part;
    }),
    false,
  );
  if (!merged) {
    throw new Error("Failed to merge the tiara's geometry!");
  }
  return merged;
}

/** The silver of the ornament: the peaks in one flat, scalloped piece. */
export function createTiaraOrnamentGeometry(): BufferGeometry {
  const w: number = ORNAMENT_HALF_WIDTH;
  const h: number = TIARA_ORNAMENT_HEIGHT;
  const outline = new Shape();
  outline.moveTo(-w, 0);
  outline.quadraticCurveTo(-w * 0.85, h * 0.32, -w * 0.62, h * 0.52);
  outline.quadraticCurveTo(-w * 0.45, h * 0.25, -w * 0.25, h * 0.32);
  outline.quadraticCurveTo(-w * 0.08, h * 0.55, 0, h);
  outline.quadraticCurveTo(w * 0.08, h * 0.55, w * 0.25, h * 0.32);
  outline.quadraticCurveTo(w * 0.45, h * 0.25, w * 0.62, h * 0.52);
  outline.quadraticCurveTo(w * 0.85, h * 0.32, w, 0);
  outline.closePath();
  const ornament = new ExtrudeGeometry(outline, { depth: ORNAMENT_DEPTH, bevelEnabled: false, curveSegments: 8 });
  ornament.translate(0, 0, -ORNAMENT_DEPTH / 2);
  return merge([ornament]);
}

/** The gems: a heart at the middle, a round gem on each side peak. */
export function createTiaraGemGeometry(): BufferGeometry {
  const s: number = HEART_SIZE / 2;
  const heart = new Shape();
  heart.moveTo(0, -s);
  heart.bezierCurveTo(-s * 0.3, -s * 0.55, -s * 1.1, -s * 0.15, -s * 1.0, s * 0.35);
  heart.bezierCurveTo(-s * 0.9, s * 0.95, -s * 0.15, s * 1.0, 0, s * 0.45);
  heart.bezierCurveTo(s * 0.15, s * 1.0, s * 0.9, s * 0.95, s * 1.0, s * 0.35);
  heart.bezierCurveTo(s * 1.1, -s * 0.15, s * 0.3, -s * 0.55, 0, -s);
  const gem = new ExtrudeGeometry(heart, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 6,
  });
  gem.translate(0, TIARA_HEART_Y, ORNAMENT_DEPTH / 2);
  const sideGems: BufferGeometry[] = [-1, 1].map((side) => {
    const round = new SphereGeometry(0.018, 8, 6);
    round.scale(1, 1, 0.6);
    round.translate(side * ORNAMENT_HALF_WIDTH * 0.62, TIARA_ORNAMENT_HEIGHT * 0.36, ORNAMENT_DEPTH / 2 + 0.004);
    return round;
  });
  return merge([gem, ...sideGems]);
}
