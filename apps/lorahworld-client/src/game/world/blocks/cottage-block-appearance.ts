// cottage-block-appearance.ts
//
// How the cottage furnishings look (see the common package's
// cottage-block-types.ts), split out of block-appearance.ts: the
// `flower_pot` shape — a round terracotta pot with a rolled rim, a disc of
// dark soil, two leaves and a pink bloom with a sunny eye — and the
// `lantern` shape — a little iron lantern on a square foot, four corner
// posts round a glowing amber glass, a pyramid roof and a ring handle on
// top. Both are vertex-coloured parts merged into one geometry each,
// standing on the cell floor well inside it; the lantern's glass is a
// second geometry group with its own self-lit material, like the
// campfire's flames, so one instanced mesh draws a whole row of them. The
// planks, the hay bale and the bookshelf are textured cubes and the rug a
// carpet (block-face-textures.ts, castle-block-appearance.ts).

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  MeshStandardMaterial,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BlockShape } from "@lorahworld/common/Blocks";
import { paintGeometry } from "./paint-geometry";

/** The pot's terracotta, its paler rolled rim, and the soil in it. */
export const FLOWER_POT_CLAY_COLOR = "#D9825C" as const satisfies string;
export const FLOWER_POT_RIM_COLOR = "#E99A72" as const satisfies string;
export const FLOWER_POT_SOIL_COLOR = "#5C3C28" as const satisfies string;
/** The plant: its stem and leaves, the petals and the bloom's eye. */
export const FLOWER_POT_LEAF_COLOR = "#5FA84A" as const satisfies string;
export const FLOWER_POT_PETAL_COLOR = "#F59BC0" as const satisfies string;
export const FLOWER_POT_EYE_COLOR = "#FFD65C" as const satisfies string;

/** The lantern's soft charcoal iron, its roof a shade lighter, and its glowing glass. */
export const LANTERN_IRON_COLOR = "#4A4450" as const satisfies string;
export const LANTERN_ROOF_COLOR = "#5C5466" as const satisfies string;
export const LANTERN_GLASS_COLOR = "#FFD98A" as const satisfies string;
/** The glass glows its warm gold through the night (the block lights use the same colour). */
export const LANTERN_GLOW_COLOR = "#FFB65C" as const satisfies string;
export const LANTERN_GLASS_EMISSIVE_INTENSITY = 1.3 as const satisfies number;

/**
 * The lantern's geometry groups: the matte iron first, then the glass,
 * which gets its own self-lit material.
 */
export const LANTERN_BODY_GROUP = 0;
export const LANTERN_GLASS_GROUP = 1;

/** How high the lantern's glass sits: where its light hangs (see block-lights.ts). */
export const LANTERN_GLASS_CENTER_Y = 0.2 as const satisfies number;

/** Merges painted parts into one geometry (non-indexed, so they merge cleanly). */
function merge(parts: BufferGeometry[], what: string): BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error(`Failed to merge ${what} geometries`);
  }
  parts.forEach((piece) => piece.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** A painted, non-indexed copy of `geometry` moved to (x, y, z). */
function placed(
  geometry: BufferGeometry,
  at: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const part = geometry.index ? geometry.toNonIndexed() : geometry;
  if (part !== geometry) {
    geometry.dispose();
  }
  part.translate(at[0], at[1], at[2]);
  return paintGeometry(part, color);
}

/**
 * The flower pot: a terracotta body widening to a rolled rim, soil inside,
 * a stem rising to a five-petalled bloom with two leaves either side —
 * about two thirds of a block tall, its widest part (the rim) a quarter
 * block from the centre.
 */
export function createFlowerPotGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    // The pot, narrower at its foot, and its rolled rim
    placed(new CylinderGeometry(0.19, 0.145, 0.26, 14), [0, 0.13, 0], FLOWER_POT_CLAY_COLOR),
    placed(new CylinderGeometry(0.225, 0.215, 0.07, 14), [0, 0.29, 0], FLOWER_POT_RIM_COLOR),
    // The soil, just below the rim
    placed(new CylinderGeometry(0.19, 0.19, 0.02, 14), [0, 0.31, 0], FLOWER_POT_SOIL_COLOR),
    // The stem
    placed(new CylinderGeometry(0.014, 0.018, 0.24, 6), [0, 0.43, 0], FLOWER_POT_LEAF_COLOR),
  ];
  // Two leaves, lifted and leaning out either side of the stem
  for (const side of [-1, 1] as const) {
    const leaf = new IcosahedronGeometry(0.07, 1).toNonIndexed();
    leaf.scale(1.5, 0.45, 0.9);
    leaf.rotateZ(side * 0.45);
    leaf.translate(side * 0.085, 0.4 + (side > 0 ? 0.03 : 0), 0);
    parts.push(paintGeometry(leaf, FLOWER_POT_LEAF_COLOR));
  }
  // The bloom: five round petals about a sunny eye, tipped a little forward
  const bloom: BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const angle: number = (i / 5) * Math.PI * 2;
    const petal = new IcosahedronGeometry(0.052, 1).toNonIndexed();
    petal.scale(1, 0.55, 1);
    petal.translate(Math.cos(angle) * 0.062, 0, Math.sin(angle) * 0.062);
    bloom.push(paintGeometry(petal, FLOWER_POT_PETAL_COLOR));
  }
  const eye = new IcosahedronGeometry(0.04, 1).toNonIndexed();
  eye.scale(1, 0.7, 1);
  eye.translate(0, 0.012, 0);
  bloom.push(paintGeometry(eye, FLOWER_POT_EYE_COLOR));
  const head: BufferGeometry = merge(bloom, "flower pot bloom");
  head.rotateX(0.35);
  head.translate(0, 0.57, 0.02);
  parts.push(head);
  return merge(parts, "flower pot");
}

/** The flower pot's material: smooth-shaded vertex colours, a little sheen on the glaze. */
export function createFlowerPotMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
}

/**
 * The lantern: a square iron foot, four corner posts framing the glass, a
 * cap and a four-sided roof, and a ring handle standing on top — about
 * five eighths of a block tall and a third of a block across. Two
 * geometry groups: the iron ({@link LANTERN_BODY_GROUP}) and the glass
 * ({@link LANTERN_GLASS_GROUP}).
 */
export function createLanternGeometry(): BufferGeometry {
  const iron: BufferGeometry[] = [
    placed(new BoxGeometry(0.3, 0.05, 0.3), [0, 0.025, 0], LANTERN_IRON_COLOR),
    placed(new BoxGeometry(0.32, 0.04, 0.32), [0, 0.37, 0], LANTERN_IRON_COLOR),
  ];
  for (const x of [-0.12, 0.12]) {
    for (const z of [-0.12, 0.12]) {
      iron.push(placed(new BoxGeometry(0.04, 0.3, 0.04), [x, 0.2, z], LANTERN_IRON_COLOR));
    }
  }
  // A four-sided roof, turned square to the frame
  const roof = new ConeGeometry(0.2, 0.14, 4).toNonIndexed();
  roof.rotateY(Math.PI / 4);
  iron.push(placed(roof, [0, 0.46, 0], LANTERN_ROOF_COLOR));
  // The ring handle, standing upright on the roof's peak
  iron.push(placed(new TorusGeometry(0.055, 0.014, 6, 14), [0, 0.575, 0], LANTERN_IRON_COLOR));
  const glass: BufferGeometry[] = [
    placed(new BoxGeometry(0.2, 0.3, 0.2), [0, LANTERN_GLASS_CENTER_Y, 0], LANTERN_GLASS_COLOR),
  ];
  const body: BufferGeometry = merge(iron, "lantern frame");
  const core: BufferGeometry = merge(glass, "lantern glass");
  const merged = mergeGeometries([body, core], true);
  if (!merged) {
    throw new Error("Failed to merge lantern geometry groups");
  }
  body.dispose();
  core.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** The lantern's materials, by geometry group: matte iron, and the self-lit glass. */
export function createLanternMaterial(): MeshStandardMaterial[] {
  const materials: MeshStandardMaterial[] = [];
  materials[LANTERN_BODY_GROUP] = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    flatShading: true,
  });
  materials[LANTERN_GLASS_GROUP] = new MeshStandardMaterial({
    vertexColors: true,
    emissive: new Color(LANTERN_GLOW_COLOR),
    emissiveIntensity: LANTERN_GLASS_EMISSIVE_INTENSITY,
    roughness: 0.4,
  });
  return materials;
}

/** The geometry of a cottage shape, or null for every other shape. */
export function createCottageShapeGeometry(shape: BlockShape): BufferGeometry | null {
  switch (shape) {
    case "flower_pot":
      return createFlowerPotGeometry();
    case "lantern":
      return createLanternGeometry();
    default:
      return null;
  }
}

/** The material (set) of a cottage shape, or null for every other shape. */
export function createCottageShapeMaterial(
  shape: BlockShape,
): MeshStandardMaterial | MeshStandardMaterial[] | null {
  switch (shape) {
    case "flower_pot":
      return createFlowerPotMaterial();
    case "lantern":
      return createLanternMaterial();
    default:
      return null;
  }
}
