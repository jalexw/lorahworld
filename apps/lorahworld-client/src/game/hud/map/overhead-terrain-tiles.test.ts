import { describe, expect, test } from "bun:test";
import { isSurfaceTerrainDefinition, type TerrainDefinition } from "@lorahworld/common/Terrain";
import { chunkSquare, createGeneratedWorld } from "@/game/world-session/generated-world";
import { paintCliff, paintSurface } from "./overhead-terrain-painters";
import { rasterizeOverheadTerrain, type OverheadTerrainRaster } from "./overhead-terrain-raster";
import { overheadTerrainTile } from "./overhead-terrain-tiles";

/** The raster painted piece by piece, as it was before tiles were cached. */
function paintedDirectly(terrains: readonly TerrainDefinition[], like: OverheadTerrainRaster): OverheadTerrainRaster {
  const raster: OverheadTerrainRaster = { ...like, data: new Uint8ClampedArray(like.data.length) };
  for (const terrain of terrains) {
    if (isSurfaceTerrainDefinition(terrain)) paintSurface(raster, terrain);
  }
  for (const terrain of terrains) {
    if (terrain.geometry_type === "cliff") paintCliff(raster, terrain);
  }
  return raster;
}

describe("overhead terrain tiles", () => {
  for (const generator of ["biome_v2", "biome_v1"] as const) {
    test(`a raster of cached tiles is pixel for pixel the painted one (${generator})`, () => {
      const { terrain } = createGeneratedWorld(`overhead-tiles-${generator}`, generator).payload(chunkSquare(1, -1, 1));
      const raster = rasterizeOverheadTerrain(terrain)!;
      expect(Buffer.from(raster.data).equals(Buffer.from(paintedDirectly(terrain, raster).data))).toBe(true);
      // ...and again from the cache, as the next crossing re-rasterizes
      const again = rasterizeOverheadTerrain(terrain)!;
      expect(Buffer.from(again.data).equals(Buffer.from(raster.data))).toBe(true);
    });
  }

  test("paints each piece once", () => {
    const { terrain } = createGeneratedWorld("overhead-tiles-cache").payload([[0, 0]]);
    const surface = terrain.find(isSurfaceTerrainDefinition)!;
    expect(overheadTerrainTile(surface, 2)).toBe(overheadTerrainTile(surface, 2));
    // A coarser map paints its own
    expect(overheadTerrainTile(surface, 1).width).toBe(surface.width);
  });
});
