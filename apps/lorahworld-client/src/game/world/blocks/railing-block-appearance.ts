// railing-block-appearance.ts
//
// How the `railing` shape looks (the castle's drawbridge railing, see the
// common package's castle-block-types.ts): a black-oak post up the middle
// of the cell, capped in iron, and two rails through it — one at the top,
// one halfway down — running the cell's full width across its front (along
// x before the block's facing turns it), so a row of them joins up into one
// railing. Vertex-coloured parts merged into one geometry.

import { BoxGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BLOCK_SIZE } from "@lorahworld/common/Blocks";
import { BLOCK_TYPE_COLORS } from "./block-colors";
import { paintGeometry } from "./paint-geometry";

export const RAILING_POST_COLOR = "#3E2A18";
export const RAILING_RAIL_COLOR = BLOCK_TYPE_COLORS.DRAWBRIDGE_RAILING;
export const RAILING_CAP_COLOR = "#3A3A40";

/** How high the top rail's top stands: the cell's top, under the post's cap. */
export const RAILING_HEIGHT = 0.95 as const satisfies number;

function part(
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  color: string,
): BufferGeometry {
  const box = new BoxGeometry(size[0], size[1], size[2]).toNonIndexed();
  box.translate(at[0], at[1], at[2]);
  return paintGeometry(box, color);
}

export function createRailingGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [
    part([0.16, RAILING_HEIGHT, 0.16], [0, RAILING_HEIGHT / 2, 0], RAILING_POST_COLOR),
    part([0.2, 0.05, 0.2], [0, RAILING_HEIGHT + 0.025, 0], RAILING_CAP_COLOR),
    part([BLOCK_SIZE, 0.1, 0.1], [0, RAILING_HEIGHT - 0.06, 0], RAILING_RAIL_COLOR),
    part([BLOCK_SIZE, 0.08, 0.08], [0, 0.5, 0], RAILING_RAIL_COLOR),
  ];
  const merged = mergeGeometries(parts, false);
  if (!merged) {
    throw new Error("Failed to merge railing geometries");
  }
  parts.forEach((piece) => piece.dispose());
  merged.computeBoundingSphere();
  return merged;
}
