import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Shape, SphereGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FABRIC_TILE_SPAN } from "../../fabric/fabric";

/**
 * A tied ribbon bow, in its own frame: +x across (the loops reach left and
 * right), +y up, +z out of its face. Two plump loops pinched into a knot at
 * the middle, perked up a little, with a crease down each loop's face; a
 * rounded knot; and two tails hanging down and out from behind the knot,
 * their ends cut into a notch. Every bow in the game — a hair bow, a
 * ribbon's, a dress's sash — is this one shape at its own size, built once
 * per size and shared.
 */
export interface IBowShape {
  /** Tip to tip across the loops. */
  readonly span: number;
  /** How tall a loop is at its fullest. */
  readonly loopHeight: number;
  /** How deep a loop is, front to back. */
  readonly thickness: number;
  /** How far the tails hang below the knot (0 for none). */
  readonly tailLength: number;
  /** How far each loop is tipped up from level (radians). */
  readonly perk?: number;
}

export interface IBowGeometry {
  /** The loops, the knot and the tails, merged: one mesh in the ribbon's material. */
  readonly geometry: BufferGeometry;
  /** The lowest point of the tails, below the knot. */
  readonly bottomY: number;
}

/** How narrow a loop pinches where it meets the knot, as a share of its height. */
const LOOP_PINCH: number = 0.32;
/** How deep the crease down a loop's face is, as a share of its thickness. */
const LOOP_CREASE: number = 0.32;
const TAIL_SPLAY: number = 0.42;

function smoothstep(from: number, to: number, value: number): number {
  const t: number = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** Texture coordinates in print tiles: across and up the bow's face. */
function setFaceUVs(geometry: BufferGeometry): BufferGeometry {
  const positions = geometry.getAttribute("position");
  const uvs = new Float32Array(positions.count * 2);
  for (let index = 0; index < positions.count; index++) {
    uvs[index * 2] = positions.getX(index) / FABRIC_TILE_SPAN;
    uvs[index * 2 + 1] = positions.getY(index) / FABRIC_TILE_SPAN;
  }
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  return geometry;
}

/** One loop reaching toward `side` (±1): a sphere drawn out into a pinched lobe. */
function createLoop(shape: IBowShape, side: 1 | -1): BufferGeometry {
  const loop = new SphereGeometry(1, 20, 14);
  const positions = loop.getAttribute("position");
  const length: number = shape.span / 2;
  const perk: number = shape.perk ?? 0.2;
  for (let index = 0; index < positions.count; index++) {
    const x: number = positions.getX(index);
    const y: number = positions.getY(index);
    const z: number = positions.getZ(index);
    const reach: number = (x + 1) / 2; // 0 at the knot, 1 at the loop's tip
    const taper: number = LOOP_PINCH + (1 - LOOP_PINCH) * Math.pow(Math.sin((Math.PI / 2) * reach), 0.7);
    const crease: number =
      z > 0 ? 1 - LOOP_CREASE * Math.exp(-Math.pow(y / 0.35, 2)) * smoothstep(0.15, 0.7, reach) : 1;
    const along: number = reach * length;
    const up: number = y * (shape.loopHeight / 2) * taper;
    const out: number = z * (shape.thickness / 2) * taper * crease;
    // Tip the loop up from the knot
    const cos: number = Math.cos(perk);
    const sin: number = Math.sin(perk);
    positions.setXYZ(index, side * (along * cos - up * sin), along * sin + up * cos, out);
  }
  loop.deleteAttribute("uv");
  loop.computeVertexNormals();
  return loop;
}

/** A tail: a flat strip with a notched end, hanging down and out toward `side`. */
function createTail(shape: IBowShape, side: 1 | -1): BufferGeometry {
  const width: number = shape.loopHeight * 0.42;
  const notch: number = width * 0.45;
  const outline = new Shape();
  outline.moveTo(-width / 2, 0);
  outline.lineTo(width / 2, 0);
  outline.lineTo(width / 2 + 0.002, -shape.tailLength);
  outline.lineTo(0, -shape.tailLength + notch);
  outline.lineTo(-width / 2 - 0.002, -shape.tailLength);
  outline.closePath();
  const depth: number = Math.max(0.006, shape.thickness * 0.12);
  const tail = new ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 1 });
  tail.translate(0, 0, -shape.thickness * 0.18 - depth / 2);
  tail.rotateZ(side * TAIL_SPLAY);
  tail.deleteAttribute("uv");
  return tail;
}

/** The knot round the loops' middle. */
function createKnot(shape: IBowShape): BufferGeometry {
  const radius: number = shape.loopHeight * 0.3;
  const knot = new SphereGeometry(radius, 14, 10);
  knot.scale(0.85, 1.05, Math.max(0.7, (shape.thickness * 0.62) / radius));
  knot.deleteAttribute("uv");
  return knot;
}

const BOWS = new Map<string, IBowGeometry>();

/** A bow of this shape, built on first use and shared. */
export function getBowGeometry(shape: IBowShape): IBowGeometry {
  const key: string = `${shape.span}|${shape.loopHeight}|${shape.thickness}|${shape.tailLength}|${shape.perk ?? ""}`;
  let bow: IBowGeometry | undefined = BOWS.get(key);
  if (!bow) {
    const parts: BufferGeometry[] = [createLoop(shape, 1), createLoop(shape, -1), createKnot(shape)];
    if (shape.tailLength > 0) {
      parts.push(createTail(shape, 1), createTail(shape, -1));
    }
    const nonIndexed: BufferGeometry[] = parts.map((part) => (part.index ? part.toNonIndexed() : part));
    const merged: BufferGeometry | null = mergeGeometries(nonIndexed, false);
    if (!merged) {
      throw new Error("Failed to merge a bow's geometry!");
    }
    setFaceUVs(merged);
    merged.computeBoundingSphere();
    const bottomY: number =
      shape.tailLength > 0 ? -shape.tailLength * Math.cos(TAIL_SPLAY) : -shape.loopHeight * 0.32;
    bow = { geometry: merged, bottomY };
    BOWS.set(key, bow);
  }
  return bow;
}
