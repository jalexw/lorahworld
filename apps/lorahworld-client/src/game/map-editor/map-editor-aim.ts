// map-editor-aim.ts
//
// What the map editor's crosshair points each tool at, from the same
// sight-line raycast the ordinary block edits use (`aimed-block-target.ts`)
// at the map editor's longer reach: the block a left click breaks, the
// cell a block or a prefab's ground layer would be set in, and the point on
// the ground the terrain brush strokes round. The pure helpers take the hit.

import { blockCellCenter, type BlockCellPosition, type TWorldTargetRaycastHit } from "@lorahworld/common/Blocks";
import { MAP_EDITOR_REACH } from "@lorahworld/common/MapEditor";
import computeAimedWorldTarget from "@/game/world/blocks/aimed-block-target";

/** The world target under the crosshair, at the map editor's reach. */
export function aimMapEditor(uid: string): TWorldTargetRaycastHit | null {
  return computeAimedWorldTarget(uid, MAP_EDITOR_REACH);
}

/**
 * Where the terrain brush strokes round: the ground point under the
 * crosshair, or the middle of the column of the block it is on (a tree, a
 * wall) — the ground beneath it.
 */
export function brushCenterOf(hit: TWorldTargetRaycastHit | null): [x: number, z: number] | null {
  if (!hit) {
    return null;
  }
  if (hit.kind === "terrain") {
    return [hit.point[0], hit.point[2]];
  }
  return [blockCellCenter(hit.cell[0]), blockCellCenter(hit.cell[2])];
}

/** The cell a block, or a prefab's ground layer, would be set in. */
export function placeCellOf(hit: TWorldTargetRaycastHit | null): BlockCellPosition | null {
  return hit?.place_cell ?? null;
}
