// chest-block-appearance.ts
//
// How a chest looks (see the common package's chest-block-types.ts), split
// out of block-appearance.ts: an oak chest a little smaller than its cell,
// standing on the floor — a body of oak, a lid a shade lighter above a dark
// seam, two iron straps running up its front, over the lid and down its
// back, iron caps on its corners, and a brass latch with a keyhole on its
// front. The front faces south (+z) before the block's facing turns it
// (block-instance-placement.ts). Vertex-coloured parts merged into one
// geometry, like the castle's furniture.

import { BoxGeometry, BufferGeometry, MeshStandardMaterial } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BLOCK_TYPE_COLORS } from "./block-colors";
import { paintGeometry } from "./paint-geometry";

/** The chest's width and depth, and its height to the top of the lid. */
export const CHEST_SIZE = 14 / 16;
export const CHEST_HEIGHT = 14 / 16;
/** Where the lid meets the body (the bottom of the seam), and the seam's height. */
export const CHEST_LID_SEAM_Y = 0.53;
const SEAM_HEIGHT = 0.035;
/** How far the iron and the latch stand proud of the wood. */
const IRON_PROUD = 0.0125;

export const CHEST_BODY_COLOR = BLOCK_TYPE_COLORS.CHEST;
export const CHEST_LID_COLOR = "#A06C3A" as const satisfies string;
export const CHEST_SEAM_COLOR = "#3A2614" as const satisfies string;
export const CHEST_IRON_COLOR = "#4A4A54" as const satisfies string;
export const CHEST_LATCH_COLOR = "#D4AE4C" as const satisfies string;
const KEYHOLE_COLOR = "#1A120C";

/** A box of the given size with its centre at (x, y, z), painted. */
function part(
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const box = new BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  box.translate(at[0], at[1], at[2]);
  box.deleteAttribute("uv");
  return paintGeometry(box, color);
}

export function createChestGeometry(): BufferGeometry {
  const half = CHEST_SIZE / 2;
  const seamTop = CHEST_LID_SEAM_Y + SEAM_HEIGHT;
  const lidHeight = CHEST_HEIGHT - seamTop;
  const parts: BufferGeometry[] = [
    part([CHEST_SIZE, CHEST_LID_SEAM_Y, CHEST_SIZE], [0, CHEST_LID_SEAM_Y / 2, 0], CHEST_BODY_COLOR),
    // The seam: a dark groove where the lid closes on the body
    part(
      [CHEST_SIZE - 0.03, SEAM_HEIGHT, CHEST_SIZE - 0.03],
      [0, CHEST_LID_SEAM_Y + SEAM_HEIGHT / 2, 0],
      CHEST_SEAM_COLOR,
    ),
    part([CHEST_SIZE, lidHeight, CHEST_SIZE], [0, seamTop + lidHeight / 2, 0], CHEST_LID_COLOR),
  ];
  // Two iron straps up the front, over the lid and down the back
  const strapWidth = 0.075;
  for (const x of [-0.27, 0.27]) {
    for (const side of [-1, 1]) {
      parts.push(
        part(
          [strapWidth, CHEST_HEIGHT, IRON_PROUD],
          [x, CHEST_HEIGHT / 2, side * (half + IRON_PROUD / 2)],
          CHEST_IRON_COLOR,
        ),
      );
    }
    parts.push(
      part(
        [strapWidth, IRON_PROUD, CHEST_SIZE + 2 * IRON_PROUD],
        [x, CHEST_HEIGHT + IRON_PROUD / 2, 0],
        CHEST_IRON_COLOR,
      ),
    );
  }
  // Iron caps over the four upright corners
  const cap = 0.09;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      parts.push(
        part(
          [cap, CHEST_HEIGHT + IRON_PROUD, cap],
          [
            sx * (half + IRON_PROUD - cap / 2),
            (CHEST_HEIGHT + IRON_PROUD) / 2,
            sz * (half + IRON_PROUD - cap / 2),
          ],
          CHEST_IRON_COLOR,
        ),
      );
    }
  }
  // The latch: a brass plate across the seam on the front, and its keyhole
  const latchDepth = 0.02;
  parts.push(
    part([0.13, 0.17, latchDepth], [0, CHEST_LID_SEAM_Y + 0.01, half + latchDepth / 2], CHEST_LATCH_COLOR),
    part([0.035, 0.055, 0.006], [0, CHEST_LID_SEAM_Y - 0.02, half + latchDepth + 0.003], KEYHOLE_COLOR),
  );
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge chest geometries");
  }
  parts.forEach((piece) => piece.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** A chest draws with its baked-in colours: oiled oak, iron and brass. */
export function createChestMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    flatShading: true,
  });
}
