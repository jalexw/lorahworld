import { BufferAttribute, BufferGeometry, Color, Matrix4, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { HairStyle } from "@lorahworld/common/player";
import { createBandGeometry } from "./band-geometry";
import { fitHeadRing, type IHeadRing } from "./accessory-seats";

/**
 * The flower crown: a green vine round the head, lower over the brow than
 * behind (`FLOWER_CROWN_RING`), threaded with little five-petalled flowers
 * in meadow colours and a pair of leaves between each two. One mesh, its
 * colours per vertex, fitted to each hair style and shared.
 */
export const FLOWER_CROWN_RING: IHeadRing = { angle: 0.68, tilt: 0.12, clearance: 0.03 };

const VINE_HALF_WIDTH: number = 0.022;
const FLOWERS: number = 12;
const PETAL_RADIUS: number = 0.045;
const PETAL_REACH: number = 0.04;
const HEART_RADIUS: number = 0.024;
export const FLOWER_CROWN_REACH: number = PETAL_REACH + PETAL_RADIUS;

const VINE_COLOR = new Color("#4d7c0f");
const LEAF_COLOR = new Color("#65a30d");
const HEART_COLOR = new Color("#f59e0b");
const PETAL_COLORS: readonly Color[] = ["#f9a8d4", "#ffffff", "#fde68a", "#c4b5fd", "#fda4af", "#bae6fd"].map(
  (hex) => new Color(hex),
);

/** A part painted one colour, ready to merge: no uvs, not indexed. */
function painted(geometry: BufferGeometry, color: Color): BufferGeometry {
  geometry.deleteAttribute("uv");
  const flat: BufferGeometry = geometry.index ? geometry.toNonIndexed() : geometry;
  const count: number = flat.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let index = 0; index < count; index++) {
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
  }
  flat.setAttribute("color", new BufferAttribute(colors, 3));
  return flat;
}

/** A frame at a point of the ring: +z out from the head, +x along the vine. */
function frameAt(point: Vector3, next: Vector3): Matrix4 {
  const out: Vector3 = point.clone().normalize();
  const along: Vector3 = next.clone().sub(point);
  along.addScaledVector(out, -along.dot(out)).normalize();
  const up: Vector3 = new Vector3().crossVectors(out, along).normalize();
  return new Matrix4().makeBasis(along, up, out).setPosition(point);
}

function createFlower(frame: Matrix4, color: Color, turn: number): BufferGeometry[] {
  const parts: BufferGeometry[] = [];
  for (let petal = 0; petal < 5; petal++) {
    const angle: number = turn + (petal / 5) * Math.PI * 2;
    const geometry = new SphereGeometry(PETAL_RADIUS, 8, 6);
    geometry.scale(1, 0.72, 0.42);
    geometry.rotateZ(angle);
    geometry.translate(Math.cos(angle) * PETAL_REACH, Math.sin(angle) * PETAL_REACH, 0.012);
    geometry.applyMatrix4(frame);
    parts.push(painted(geometry, color));
  }
  const heart = new SphereGeometry(HEART_RADIUS, 8, 6);
  heart.scale(1, 1, 0.7);
  heart.translate(0, 0, 0.03);
  heart.applyMatrix4(frame);
  parts.push(painted(heart, HEART_COLOR));
  return parts;
}

function createLeaves(frame: Matrix4): BufferGeometry[] {
  return [-1, 1].map((side) => {
    const leaf = new SphereGeometry(0.05, 8, 6);
    leaf.scale(1, 0.38, 0.3);
    leaf.rotateZ(side * 0.5);
    leaf.translate(side * 0.035, side * 0.012, 0.004);
    leaf.applyMatrix4(frame);
    return painted(leaf, LEAF_COLOR);
  });
}

const CROWNS = new Map<HairStyle, BufferGeometry>();

/** The flower crown set round a hair style, built once and shared. */
export function getFlowerCrownGeometry(hairStyle: HairStyle): BufferGeometry {
  let crown: BufferGeometry | undefined = CROWNS.get(hairStyle);
  if (!crown) {
    const points: Vector3[] = fitHeadRing(FLOWER_CROWN_RING, hairStyle);
    const count: number = points.length;
    const parts: BufferGeometry[] = [
      painted(createBandGeometry(points, { halfWidth: VINE_HALF_WIDTH, halfThickness: VINE_HALF_WIDTH, closed: true }), VINE_COLOR),
    ];
    const spacing: number = count / FLOWERS;
    for (let flower = 0; flower < FLOWERS; flower++) {
      const at: number = Math.round(flower * spacing);
      const between: number = Math.round(at + spacing / 2) % count;
      parts.push(
        ...createFlower(frameAt(points[at]!, points[(at + 1) % count]!), PETAL_COLORS[flower % PETAL_COLORS.length]!, flower * 0.7),
        ...createLeaves(frameAt(points[between]!, points[(between + 1) % count]!)),
      );
    }
    const merged = mergeGeometries(parts, false);
    if (!merged) {
      throw new Error("Failed to merge the flower crown's geometry!");
    }
    merged.computeBoundingSphere();
    crown = merged;
    CROWNS.set(hairStyle, crown);
  }
  return crown;
}
