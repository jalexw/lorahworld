// battleaxe-geometry.ts
//
// The battleaxe's head, as outlines: its crescent bit and the honed edge
// round the bit's front, laid out in the head's own plane (x forward from
// the haft, y up) and extruded to their thickness. Built once and shared
// by every battleaxe drawn (`BattleaxeModel`), never disposed.

import { ExtrudeGeometry, Shape, type BufferGeometry } from "three";

/** The haft, from its butt to its top spike's base. */
export const BATTLEAXE_HAFT_LENGTH = 1.0 as const satisfies number;
/** How much of the haft hangs below the grip point (the origin). */
export const BATTLEAXE_HAFT_BELOW_GRIP = 0.12 as const satisfies number;
/** The centre of the head, above the grip point. */
export const BATTLEAXE_HEAD_Y = 0.68 as const satisfies number;

/** One point of an outline: forward of the haft, and up. */
type OutlinePoint = readonly [number, number];

/** Where the bit leaves the haft's socket, above and below the head's centre. */
const SOCKET_TOP: OutlinePoint = [0.03, 0.075];
const SOCKET_BOTTOM: OutlinePoint = [0.03, -0.075];
/** The horns: the tips of the edge, swept up and down past the socket. */
export const BATTLEAXE_HORN_TOP: OutlinePoint = [0.3, 0.22];
export const BATTLEAXE_HORN_BOTTOM: OutlinePoint = [0.3, -0.22];
/** How far forward the edge reaches at its middle. */
export const BATTLEAXE_EDGE_REACH = 0.38 as const satisfies number;
/** How deep the honed edge runs back into the bit. */
const EDGE_DEPTH = 0.035;

const BIT_THICKNESS = 0.032;
const EDGE_THICKNESS = 0.018;

/**
 * The control point of a quadratic curve from `from` to `to` that passes
 * through `x` forward at its middle (both ends level about y = 0).
 */
function arcControl(from: OutlinePoint, to: OutlinePoint, middleX: number): OutlinePoint {
  return [2 * middleX - (from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
}

/** The inner line of the honed edge: the outer arc drawn in by its depth. */
function innerHorn(horn: OutlinePoint): OutlinePoint {
  return [horn[0] - EDGE_DEPTH * 0.8, horn[1] * 0.84];
}

/** The bit: from the socket, swept out to the horns and round the inner arc. */
export function createBattleaxeBitShape(): Shape {
  const top = innerHorn(BATTLEAXE_HORN_TOP);
  const bottom = innerHorn(BATTLEAXE_HORN_BOTTOM);
  const control = arcControl(top, bottom, BATTLEAXE_EDGE_REACH - EDGE_DEPTH);
  const shape = new Shape();
  shape.moveTo(SOCKET_TOP[0], SOCKET_TOP[1]);
  // The crescent's back curves in toward the haft before sweeping out
  shape.quadraticCurveTo(0.17, 0.07, top[0], top[1]);
  shape.quadraticCurveTo(control[0], control[1], bottom[0], bottom[1]);
  shape.quadraticCurveTo(0.17, -0.07, SOCKET_BOTTOM[0], SOCKET_BOTTOM[1]);
  shape.lineTo(SOCKET_TOP[0], SOCKET_TOP[1]);
  return shape;
}

/** The honed edge: the band between the bit's inner arc and the outer one. */
export function createBattleaxeEdgeShape(): Shape {
  const innerTop = innerHorn(BATTLEAXE_HORN_TOP);
  const innerBottom = innerHorn(BATTLEAXE_HORN_BOTTOM);
  const outer = arcControl(BATTLEAXE_HORN_TOP, BATTLEAXE_HORN_BOTTOM, BATTLEAXE_EDGE_REACH);
  const inner = arcControl(innerTop, innerBottom, BATTLEAXE_EDGE_REACH - EDGE_DEPTH);
  const shape = new Shape();
  shape.moveTo(BATTLEAXE_HORN_TOP[0], BATTLEAXE_HORN_TOP[1]);
  shape.quadraticCurveTo(outer[0], outer[1], BATTLEAXE_HORN_BOTTOM[0], BATTLEAXE_HORN_BOTTOM[1]);
  shape.lineTo(innerBottom[0], innerBottom[1]);
  shape.quadraticCurveTo(inner[0], inner[1], innerTop[0], innerTop[1]);
  shape.lineTo(BATTLEAXE_HORN_TOP[0], BATTLEAXE_HORN_TOP[1]);
  return shape;
}

/** Extrude an outline to a thickness, centred on its plane. */
function extrudeCentred(shape: Shape, thickness: number): BufferGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -thickness / 2);
  geometry.computeVertexNormals();
  return geometry;
}

let bitGeometry: BufferGeometry | null = null;
let edgeGeometry: BufferGeometry | null = null;

/** The bit, shared by every battleaxe (never dispose it). */
export function getBattleaxeBitGeometry(): BufferGeometry {
  bitGeometry ??= extrudeCentred(createBattleaxeBitShape(), BIT_THICKNESS);
  return bitGeometry;
}

/** The honed edge, shared by every battleaxe (never dispose it). */
export function getBattleaxeEdgeGeometry(): BufferGeometry {
  edgeGeometry ??= extrudeCentred(createBattleaxeEdgeShape(), EDGE_THICKNESS);
  return edgeGeometry;
}
