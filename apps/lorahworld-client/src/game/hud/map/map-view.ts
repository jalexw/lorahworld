// map-view.ts
//
// Viewport math shared by the minimap and the full-screen map: where the
// overhead terrain raster lands on a canvas centred on the player, where a
// world point lands on that canvas, and which way the player marker points.
// Pure functions so the layout is unit-testable without a canvas.

import type { OverheadTerrainRaster } from "./overhead-terrain-raster";

export interface OverheadMapViewport {
  /** World position at the canvas centre (the player). */
  center_x: number;
  center_z: number;
  /** World units shown across the canvas width; the height follows the aspect. */
  world_span: number;
  width_px: number;
  height_px: number;
}

export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Canvas pixels per world unit for this viewport. */
export function mapPixelsPerWorldUnit(view: OverheadMapViewport): number {
  return view.width_px / view.world_span;
}

/**
 * Canvas coordinates of a world point: x runs east, and since north is -z
 * and canvas y grows downwards, y runs with z directly.
 */
export function worldToMapPixel(
  view: OverheadMapViewport,
  world_x: number,
  world_z: number,
): [number, number] {
  const scale = mapPixelsPerWorldUnit(view);
  return [
    view.width_px / 2 + (world_x - view.center_x) * scale,
    view.height_px / 2 + (world_z - view.center_z) * scale,
  ];
}

export interface PinnedMapPixel {
  x: number;
  y: number;
  /** Whether the point lay beyond the edge and was pulled in to it. */
  pinned: boolean;
}

/**
 * Canvas coordinates of a world point, kept at least `inset_px` inside the
 * canvas edge: a point beyond it is pulled in along the line from the
 * centre (the player), so its marker sits on the rim pointing the way.
 */
export function pinnedMapPixel(
  view: OverheadMapViewport,
  world_x: number,
  world_z: number,
  inset_px: number,
): PinnedMapPixel {
  const [x, y] = worldToMapPixel(view, world_x, world_z);
  const center_x = view.width_px / 2;
  const center_y = view.height_px / 2;
  const half_width = center_x - inset_px;
  const half_height = center_y - inset_px;
  // How far out the point lies, as a multiple of the inset rim (> 1: beyond it)
  const reach = Math.max(
    half_width > 0 ? Math.abs(x - center_x) / half_width : 0,
    half_height > 0 ? Math.abs(y - center_y) / half_height : 0,
  );
  if (reach <= 1) {
    return { x, y, pinned: false };
  }
  return {
    x: center_x + (x - center_x) / reach,
    y: center_y + (y - center_y) / reach,
    pinned: true,
  };
}

/** Where to draw the whole raster on the canvas (its `drawImage` destination). */
export function overheadRasterDestinationRect(
  raster: Pick<
    OverheadTerrainRaster,
    "origin_x" | "origin_z" | "width" | "height" | "pixels_per_world_unit"
  >,
  view: OverheadMapViewport,
): PixelRect {
  const scale = mapPixelsPerWorldUnit(view);
  const [x, y] = worldToMapPixel(view, raster.origin_x, raster.origin_z);
  return {
    x,
    y,
    width: (raster.width / raster.pixels_per_world_unit) * scale,
    height: (raster.height / raster.pixels_per_world_unit) * scale,
  };
}

/**
 * The world span (across the canvas width) that fits a footprint of the
 * given world extents on a canvas of the given aspect, plus a margin.
 */
export function fitWorldSpan(
  extent_x: number,
  extent_z: number,
  width_px: number,
  height_px: number,
  margin_fraction: number = 0.1,
): number {
  const aspect = height_px > 0 ? width_px / height_px : 1;
  const span = Math.max(extent_x, extent_z * aspect, 1);
  return span * (1 + margin_fraction);
}

/**
 * Clockwise rotation, in degrees, of an up-pointing marker so it faces the
 * camera's heading on a north-up map. The camera's forward vector is
 * (sin yaw, 0, cos yaw), and the initial yaw of PI faces north (-z).
 */
export function playerMarkerRotationDegrees(yaw: number): number {
  return (Math.atan2(Math.sin(yaw), -Math.cos(yaw)) * 180) / Math.PI;
}
