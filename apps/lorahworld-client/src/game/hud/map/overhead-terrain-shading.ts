// overhead-terrain-shading.ts
//
// The overhead raster's shape and its colour rules: one swatch per terrain
// type, lightened with height so mountains read pale and ocean floors dark.

export interface OverheadTerrainRaster {
  /** RGBA pixels, row-major, `width * height * 4` bytes. Row 0 is north. */
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
  /** World x of the raster's left edge. */
  origin_x: number;
  /** World z of the raster's top edge (north = -z is up). */
  origin_z: number;
  /** Raster resolution; may be lower than requested for very wide terrain. */
  pixels_per_world_unit: number;
}

/** Resolution the maps rasterize at: two pixels per world unit. */
export const OVERHEAD_MAP_PIXELS_PER_WORLD_UNIT = 2 as const satisfies number;

/**
 * Longest side a raster may have; wider terrain (an admin streaming a huge
 * area) is rasterized coarser instead of allocating without bound.
 */
export const MAX_OVERHEAD_RASTER_SIDE_PX = 2048 as const satisfies number;

/** Colour of the background under any pixel no terrain covers. */
export const OVERHEAD_MAP_BACKGROUND_COLOR = "#0B1020";

/** Cliff seams keep this fraction of the colour underneath them. */
export const CLIFF_SEAM_SHADE = 0.45;

/** Brightness change per world unit of surface height. */
const HEIGHT_SHADE_PER_UNIT = 0.04;
const MIN_HEIGHT_SHADE = 0.6;
const MAX_HEIGHT_SHADE = 1.4;

export function parseHexColor(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/** How much brighter (>1) or darker (<1) a surface at this height paints. */
export function heightShade(height: number): number {
  return Math.min(
    MAX_HEIGHT_SHADE,
    Math.max(MIN_HEIGHT_SHADE, 1 + height * HEIGHT_SHADE_PER_UNIT),
  );
}
