// overhead-terrain-tiles.ts
//
// Each surface piece's overhead pixels, painted once per definition (they
// are immutable in the terrain store, and the colour rules depend on
// nothing but the piece itself) and blitted into the map's raster row by
// row. Re-rasterizing the loaded terrain on every chunk border crossing
// used to repaint every pixel of every piece — some 100 ms at render
// distance 14, once a second at a sprint — where blitting the cached tiles
// is a copy. Only for pieces that sit on the raster's pixel grid (always,
// at the default resolution: pieces lie on the world lattice); anything
// else is painted directly. Pure apart from the cache.

import type { SurfaceTerrainDefinition } from "@lorahworld/common/Terrain";
import { paintSurface } from "./overhead-terrain-painters";
import type { OverheadTerrainRaster } from "./overhead-terrain-shading";

interface ICachedTile {
  pixels_per_world_unit: number;
  tile: OverheadTerrainRaster;
  /** The tile's pixels a 32-bit word each, for copying. */
  words: Uint32Array;
}

const tiles = new WeakMap<SurfaceTerrainDefinition, ICachedTile>();

function isWhole(value: number): boolean {
  return Math.abs(value - Math.round(value)) < 1e-9;
}

/** The piece's own pixels: a raster exactly covering its footprint. */
export function overheadTerrainTile(
  terrain: SurfaceTerrainDefinition,
  pixels_per_world_unit: number,
): OverheadTerrainRaster {
  return cachedTile(terrain, pixels_per_world_unit).tile;
}

function cachedTile(terrain: SurfaceTerrainDefinition, pixels_per_world_unit: number): ICachedTile {
  const cached = tiles.get(terrain);
  if (cached?.pixels_per_world_unit === pixels_per_world_unit) {
    return cached;
  }
  const width = Math.max(1, Math.round(terrain.width * pixels_per_world_unit));
  const height = Math.max(1, Math.round(terrain.length * pixels_per_world_unit));
  const tile: OverheadTerrainRaster = {
    data: new Uint8ClampedArray(width * height * 4),
    width,
    height,
    origin_x: terrain.origin[0],
    origin_z: terrain.origin[2],
    pixels_per_world_unit,
  };
  paintSurface(tile, terrain);
  const entry: ICachedTile = { pixels_per_world_unit, tile, words: new Uint32Array(tile.data.buffer) };
  tiles.set(terrain, entry);
  return entry;
}

const rasterWords = new WeakMap<Uint8ClampedArray, Uint32Array>();

/** A raster's pixels a 32-bit word each (made once per raster). */
function wordsOf(raster: OverheadTerrainRaster): Uint32Array {
  let words = rasterWords.get(raster.data);
  if (!words) {
    words = new Uint32Array(raster.data.buffer, raster.data.byteOffset, raster.data.length / 4);
    rasterWords.set(raster.data, words);
  }
  return words;
}

/**
 * Paint a surface piece into the raster from its cached tile — the same
 * pixels {@link paintSurface} would paint — or paint it directly when it
 * does not sit on the raster's pixel grid.
 */
export function blitSurface(raster: OverheadTerrainRaster, terrain: SurfaceTerrainDefinition): void {
  const { pixels_per_world_unit: ppwu } = raster;
  const left: number = (terrain.origin[0] - raster.origin_x) * ppwu;
  const top: number = (terrain.origin[2] - raster.origin_z) * ppwu;
  if (!isWhole(left) || !isWhole(top) || !isWhole(terrain.width * ppwu) || !isWhole(terrain.length * ppwu)) {
    paintSurface(raster, terrain);
    return;
  }
  const { tile, words } = cachedTile(terrain, ppwu);
  const target: Uint32Array = wordsOf(raster);
  const x0: number = Math.round(left);
  const y0: number = Math.round(top);
  // Clipped to the raster, as painting is
  const from_x: number = Math.max(0, -x0);
  const to_x: number = Math.min(tile.width, raster.width - x0);
  for (let ty = Math.max(0, -y0); ty < tile.height && y0 + ty < raster.height; ty++) {
    const source_row: number = ty * tile.width;
    const target_row: number = (y0 + ty) * raster.width + x0;
    for (let tx = from_x; tx < to_x; tx++) {
      target[target_row + tx] = words[source_row + tx]!;
    }
  }
}
