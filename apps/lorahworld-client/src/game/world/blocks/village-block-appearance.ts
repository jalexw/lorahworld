// village-block-appearance.ts
//
// How the village's shaped blocks look (see the common package's
// village-block-types.ts), split out of block-appearance.ts:
//
//   - `window`: an oak frame filling its cell's face — two posts, a head
//     and a deeper sill — round four panes of glass split by a mullion and
//     a transom, upright across the middle of the cell and facing south
//     (+z) before its facing turns it. The glass is a second geometry group
//     with its own clear, glossy material, so one instanced mesh draws a
//     whole row of windows.
//   - `table`: an oak top on an apron and four square legs, standing on
//     the cell floor.
//   - `chair`: a ladder-backed oak chair with a woven straw seat, its seat's
//     front to the south (+z) and its back to the north.
//
// All vertex-coloured parts merged into one geometry each, inside the unit
// cell and on or above its floor. The plain cubes (planks, thatch, bricks,
// plaster, the timber frame, the barrel) are textured (block-face-
// textures.ts), and the stairs cut from the planks' and thatch's textures
// (masonry-block-appearance.ts).

import { BoxGeometry, BufferGeometry, Color, MeshStandardMaterial } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BlockShape } from "@lorahworld/common/Blocks";
import { paintGeometry } from "./paint-geometry";

/** The window's oak frame and its sill a shade lighter, and the glass. */
export const WINDOW_FRAME_COLOR = "#A87A4E" as const satisfies string;
export const WINDOW_SILL_COLOR = "#C49662" as const satisfies string;
export const WINDOW_GLASS_COLOR = "#D6EEF8" as const satisfies string;
/** How much the glass lets through: a clear pane with a sky-blue sheen. */
export const WINDOW_GLASS_OPACITY = 0.3 as const satisfies number;

/** The window's geometry groups: the oak first, then the glass. */
export const WINDOW_FRAME_GROUP = 0;
export const WINDOW_GLASS_GROUP = 1;

/** How thick the window's frame is through the wall, and how wide its members are. */
export const WINDOW_FRAME_DEPTH = 0.18 as const satisfies number;
export const WINDOW_FRAME_WIDTH = 0.1 as const satisfies number;

/** The table's oak: its top a shade lighter than its legs. */
export const TABLE_TOP_COLOR = "#C49662" as const satisfies string;
export const TABLE_LEG_COLOR = "#A27448" as const satisfies string;
/** How high the table's top stands. */
export const TABLE_HEIGHT = 0.78 as const satisfies number;

/** The chair's oak and its woven straw seat. */
export const CHAIR_WOOD_COLOR = "#A27448" as const satisfies string;
export const CHAIR_SEAT_COLOR = "#E0C070" as const satisfies string;
/** How high the chair's seat and its back stand. */
export const CHAIR_SEAT_HEIGHT = 0.46 as const satisfies number;
export const CHAIR_BACK_HEIGHT = 0.98 as const satisfies number;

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

/** A painted box spanning `min` to `max` in the cell's own coordinates. */
function box(
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const geometry = new BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]).toNonIndexed();
  geometry.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return paintGeometry(geometry, color);
}

/**
 * The window: the oak frame round the cell's face, the mullion and transom
 * crossing it, a sill standing a little proud of the wall on its front,
 * and the glass in the middle of the frame's depth. Two geometry groups:
 * the oak ({@link WINDOW_FRAME_GROUP}) and the glass
 * ({@link WINDOW_GLASS_GROUP}).
 */
export function createWindowGeometry(): BufferGeometry {
  const d: number = WINDOW_FRAME_DEPTH / 2;
  const w: number = WINDOW_FRAME_WIDTH;
  const oak: BufferGeometry[] = [
    // The posts either side, and the head over them
    box([-0.5, w, -d], [-0.5 + w, 1 - w, d], WINDOW_FRAME_COLOR),
    box([0.5 - w, w, -d], [0.5, 1 - w, d], WINDOW_FRAME_COLOR),
    box([-0.5, 1 - w, -d], [0.5, 1, d], WINDOW_FRAME_COLOR),
    // The sill, deeper than the frame and standing out on the front
    box([-0.5, 0, -d], [0.5, w, d + 0.06], WINDOW_SILL_COLOR),
    // The mullion and the transom, slimmer than the frame
    box([-0.025, w, -d * 0.6], [0.025, 1 - w, d * 0.6], WINDOW_FRAME_COLOR),
    box([-0.5 + w, 0.525, -d * 0.6], [0.5 - w, 0.575, d * 0.6], WINDOW_FRAME_COLOR),
  ];
  const glass: BufferGeometry[] = [box([-0.5 + w, w, -0.01], [0.5 - w, 1 - w, 0.01], WINDOW_GLASS_COLOR)];
  const frame: BufferGeometry = merge(oak, "window frame");
  const pane: BufferGeometry = merge(glass, "window glass");
  const merged = mergeGeometries([frame, pane], true);
  if (!merged) {
    throw new Error("Failed to merge window geometry groups");
  }
  frame.dispose();
  pane.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** The window's materials, by geometry group: matte oak, and clear glossy glass. */
export function createWindowMaterial(): MeshStandardMaterial[] {
  const materials: MeshStandardMaterial[] = [];
  materials[WINDOW_FRAME_GROUP] = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    flatShading: true,
  });
  materials[WINDOW_GLASS_GROUP] = new MeshStandardMaterial({
    color: new Color(WINDOW_GLASS_COLOR),
    transparent: true,
    opacity: WINDOW_GLASS_OPACITY,
    roughness: 0.08,
    metalness: 0.1,
    // Glass never hides what stands behind it
    depthWrite: false,
  });
  return materials;
}

/** The table: an oak top over an apron, on four square legs. */
export function createTableGeometry(): BufferGeometry {
  const top: number = TABLE_HEIGHT;
  const parts: BufferGeometry[] = [
    box([-0.46, top - 0.08, -0.46], [0.46, top, 0.46], TABLE_TOP_COLOR),
    // The apron, set in under the top
    box([-0.38, top - 0.18, -0.38], [0.38, top - 0.08, -0.34], TABLE_LEG_COLOR),
    box([-0.38, top - 0.18, 0.34], [0.38, top - 0.08, 0.38], TABLE_LEG_COLOR),
    box([-0.38, top - 0.18, -0.34], [-0.34, top - 0.08, 0.34], TABLE_LEG_COLOR),
    box([0.34, top - 0.18, -0.34], [0.38, top - 0.08, 0.34], TABLE_LEG_COLOR),
  ];
  for (const x of [-0.38, 0.32]) {
    for (const z of [-0.38, 0.32]) {
      parts.push(box([x, 0, z], [x + 0.06, top - 0.08, z + 0.06], TABLE_LEG_COLOR));
    }
  }
  return merge(parts, "table");
}

/**
 * The chair: four legs — the back pair running on up as the uprights of a
 * ladder back with two rails between them — and a woven seat, its front
 * to the south (+z).
 */
export function createChairGeometry(): BufferGeometry {
  const seat: number = CHAIR_SEAT_HEIGHT;
  const parts: BufferGeometry[] = [
    box([-0.24, seat - 0.06, -0.24], [0.24, seat, 0.24], CHAIR_SEAT_COLOR),
    // The front legs, and the back legs rising into the uprights
    box([-0.24, 0, 0.18], [-0.18, seat - 0.06, 0.24], CHAIR_WOOD_COLOR),
    box([0.18, 0, 0.18], [0.24, seat - 0.06, 0.24], CHAIR_WOOD_COLOR),
    box([-0.24, 0, -0.24], [-0.18, CHAIR_BACK_HEIGHT, -0.18], CHAIR_WOOD_COLOR),
    box([0.18, 0, -0.24], [0.24, CHAIR_BACK_HEIGHT, -0.18], CHAIR_WOOD_COLOR),
    // The ladder back's rails
    box([-0.18, 0.64, -0.235], [0.18, 0.7, -0.185], CHAIR_WOOD_COLOR),
    box([-0.18, 0.84, -0.235], [0.18, 0.92, -0.185], CHAIR_WOOD_COLOR),
    // A stretcher between the front legs
    box([-0.18, 0.12, 0.195], [0.18, 0.16, 0.225], CHAIR_WOOD_COLOR),
  ];
  return merge(parts, "chair");
}

/** The furniture's material: flat-shaded vertex colours, like the fence's oak. */
export function createFurnitureMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true });
}

/** The geometry of a village shape, or null for every other shape. */
export function createVillageShapeGeometry(shape: BlockShape): BufferGeometry | null {
  switch (shape) {
    case "window":
      return createWindowGeometry();
    case "table":
      return createTableGeometry();
    case "chair":
      return createChairGeometry();
    default:
      return null;
  }
}

/** The material (set) of a village shape, or null for every other shape. */
export function createVillageShapeMaterial(
  shape: BlockShape,
): MeshStandardMaterial | MeshStandardMaterial[] | null {
  switch (shape) {
    case "window":
      return createWindowMaterial();
    case "table":
    case "chair":
      return createFurnitureMaterial();
    default:
      return null;
  }
}
