// draw-map-dungeon-rifts.ts
//
// Marks the open dungeon rifts on an overhead map canvas: a crimson glow
// round an upright rift in rift-stone rim, the same colours the arch is
// built from. A rift beyond the canvas edge (the minimap shows less than
// the loaded ground) is pinned to the rim, fainter, pointing the way.

import { createPerChunkBlockFilter, type TBlockChunks } from "@/stores/block-chunks";
import {
  BLOCK_TYPE_COLORS,
  DUNGEON_PORTAL_EMISSIVE_COLOR,
} from "@/game/world/blocks/block-colors";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { pinnedMapPixel, type OverheadMapViewport } from "./map-view";
import {
  findMapDungeonRifts,
  isDungeonRiftCell,
  type IMapDungeonRift,
} from "./map-dungeon-rifts";

/** How far inside the canvas edge a pinned rift's marker sits, in CSS pixels. */
export const DUNGEON_RIFT_MARKER_INSET_PX = 8 as const satisfies number;

/** Opacity of a rift marker pinned to the rim (the rift is further off). */
const PINNED_RIFT_MARKER_ALPHA = 0.7 as const satisfies number;

const RIFT_GLOW_COLOR = "rgba(255, 48, 48, 0.35)" as const satisfies string;

/** The rift cells of the loaded chunks, each chunk filtered once. */
const riftCellsOf = createPerChunkBlockFilter(isDungeonRiftCell);

/**
 * One rift list per block chunks snapshot, shared by the minimap and the
 * full-screen map. The blocks store replaces the chunk map on every
 * change, so its identity is the cache key.
 */
const riftCache = new WeakMap<TBlockChunks, IMapDungeonRift[]>();

export function mapDungeonRiftsFor(block_chunks: TBlockChunks): IMapDungeonRift[] {
  let rifts = riftCache.get(block_chunks);
  if (!rifts) {
    rifts = measurePerf("map.rifts", () => findMapDungeonRifts(riftCellsOf(block_chunks)));
    riftCache.set(block_chunks, rifts);
  }
  return rifts;
}

function drawRiftMarker(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  pinned: boolean,
): void {
  context.globalAlpha = pinned ? PINNED_RIFT_MARKER_ALPHA : 1;
  context.beginPath();
  context.arc(x, y, 6.5, 0, Math.PI * 2);
  context.fillStyle = RIFT_GLOW_COLOR;
  context.fill();
  context.beginPath();
  context.ellipse(x, y, 3, 4.5, 0, 0, Math.PI * 2);
  context.fillStyle = DUNGEON_PORTAL_EMISSIVE_COLOR;
  context.fill();
  context.lineWidth = 1.5;
  context.strokeStyle = BLOCK_TYPE_COLORS.DUNGEON_GATE;
  context.stroke();
  context.globalAlpha = 1;
}

/** Mark every rift on a canvas laid out by `view` (CSS-pixel transform set). */
export function drawMapDungeonRifts(
  context: CanvasRenderingContext2D,
  view: OverheadMapViewport,
  rifts: readonly IMapDungeonRift[],
): void {
  for (const rift of rifts) {
    const { x, y, pinned } = pinnedMapPixel(
      view,
      rift.x,
      rift.z,
      DUNGEON_RIFT_MARKER_INSET_PX,
    );
    drawRiftMarker(context, x, y, pinned);
  }
}
